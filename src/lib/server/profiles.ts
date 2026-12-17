// 후보 4명의 설정(이름·나이·직업·첫인상·외형 묘사)을 AI로 만든다.
// 기본은 Gemini (키 하나로 운영). CHIZURU_TEXT_PROVIDER=claude 로 Claude를 쓸 수도 있다.
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { describeRequest, PROFILE_SYSTEM, type CandidateRequest, type ProfileDraft } from "../engine/prompts";
import { sanitizeDraft } from "../engine/sanitize";
import { config, textModel } from "./config";
import { gemini } from "./images";

const Draft = z.object({
  name: z.string(),
  age: z.number(),
  job: z.string(),
  summary: z.string(),
  tags: z.array(z.string()),
  visual: z.string(),
});
const Drafts = z.object({ candidates: z.array(Draft) });

const userText = (req: CandidateRequest) => `${describeRequest(req)}\n\n후보 4명을 만들어 줘.`;

let anthropic: Anthropic | null = null;

async function withClaude(req: CandidateRequest) {
  anthropic ??= new Anthropic({ apiKey: config.anthropicKey, maxRetries: 2, timeout: 60_000 });
  const res = await anthropic.messages.parse({
    model: textModel(),
    max_tokens: 4000,
    output_config: { effort: "low", format: zodOutputFormat(Drafts) },
    system: PROFILE_SYSTEM,
    messages: [{ role: "user", content: userText(req) }],
  });
  if (res.stop_reason === "refusal") throw new Error("refusal");
  return res.parsed_output?.candidates ?? [];
}

/** Gemini에 넘길 JSON 모양 (4명 고정) */
const GEMINI_SCHEMA = {
  type: "object",
  properties: {
    candidates: {
      type: "array",
      minItems: 4,
      maxItems: 4,
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          age: { type: "integer" },
          job: { type: "string" },
          summary: { type: "string" },
          tags: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
          visual: { type: "string" },
        },
        required: ["name", "age", "job", "summary", "tags", "visual"],
      },
    },
  },
  required: ["candidates"],
};

async function withGemini(req: CandidateRequest) {
  const interaction = await gemini().interactions.create({
    model: textModel(),
    system_instruction: PROFILE_SYSTEM,
    input: [{ type: "text", text: userText(req) }],
    response_format: { type: "text", mime_type: "application/json", schema: GEMINI_SCHEMA },
    generation_config: { max_output_tokens: 4000 },
  });
  const parsed = Drafts.safeParse(JSON.parse(interaction.output_text ?? "{}"));
  if (!parsed.success) throw new Error("bad-json");
  return parsed.data.candidates;
}

export async function generateProfiles(req: CandidateRequest): Promise<ProfileDraft[]> {
  const list = config.textProvider === "claude" ? await withClaude(req) : await withGemini(req);
  if (list.length < 4) throw new Error("too-few");
  return list.slice(0, 4).map((d, i) => sanitizeDraft(d, req.gender, req.appearance.ageLook, i));
}
