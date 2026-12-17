// 후보 4명의 설정(이름·나이·직업·첫인상·외형 묘사)을 Claude로 만든다.
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { describeRequest, PROFILE_SYSTEM, type CandidateRequest, type ProfileDraft } from "../engine/prompts";
import { sanitizeDraft } from "../engine/sanitize";
import { config } from "./config";

const Draft = z.object({
  name: z.string(),
  age: z.number(),
  job: z.string(),
  summary: z.string(),
  tags: z.array(z.string()),
  visual: z.string(),
});
const Drafts = z.object({ candidates: z.array(Draft) });

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic({ apiKey: config.anthropicKey, maxRetries: 2, timeout: 60_000 }));

export async function generateProfiles(req: CandidateRequest): Promise<ProfileDraft[]> {
  const res = await getClient().messages.parse({
    model: config.textModel,
    max_tokens: 4000,
    output_config: { effort: "low", format: zodOutputFormat(Drafts) },
    system: PROFILE_SYSTEM,
    messages: [{ role: "user", content: `${describeRequest(req)}\n\n후보 4명을 만들어 줘.` }],
  });
  if (res.stop_reason === "refusal") throw new Error("refusal");
  const list = res.parsed_output?.candidates ?? [];
  if (list.length < 4) throw new Error("too-few");
  return list.slice(0, 4).map((d) => sanitizeDraft(d, req.gender));
}
