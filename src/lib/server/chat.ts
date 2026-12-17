// 3단계 채팅: 연인의 답장을 AI로 만든다. 기본은 Gemini, Claude도 같은 규칙으로 부를 수 있다(비교용).
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { chatSystem, chatTurn, MAX_BUBBLES, tidyReply, type ChatReply, type ChatRequest } from "../engine/chat";
import { config, DEFAULT_TEXT_MODEL } from "./config";
import { gemini } from "./images";

export type Provider = "gemini" | "claude";

/** 제공사별 채팅 모델. 기본 제공사는 CHIZURU_TEXT_MODEL 설정을 따르고, 비교용 다른 제공사는 기본 모델을 쓴다. */
export function chatModel(p: Provider) {
  return p === config.textProvider && config.textModel ? config.textModel : DEFAULT_TEXT_MODEL[p];
}

export function hasProvider(p: Provider) {
  return Boolean(p === "claude" ? config.anthropicKey : config.geminiKey);
}

const Reply = z.object({ messages: z.array(z.string()), memory: z.array(z.string()) });

const GEMINI_SCHEMA = {
  type: "object",
  properties: {
    messages: { type: "array", items: { type: "string" }, minItems: 1, maxItems: MAX_BUBBLES },
    memory: { type: "array", items: { type: "string" }, maxItems: 2 },
  },
  required: ["messages", "memory"],
};

let anthropic: Anthropic | null = null;

async function withClaude(r: ChatRequest) {
  anthropic ??= new Anthropic({ apiKey: config.anthropicKey, maxRetries: 2, timeout: 45_000 });
  const res = await anthropic.messages.parse({
    model: chatModel("claude"),
    max_tokens: 1500,
    output_config: { effort: "low", format: zodOutputFormat(Reply) },
    system: chatSystem(r.persona),
    messages: [{ role: "user", content: chatTurn(r) }],
  });
  if (res.stop_reason === "refusal") throw new Error("refusal");
  return res.parsed_output ?? null;
}

async function withGemini(r: ChatRequest) {
  const interaction = await gemini().interactions.create({
    model: chatModel("gemini"),
    system_instruction: chatSystem(r.persona),
    input: [{ type: "text", text: chatTurn(r) }],
    response_format: { type: "text", mime_type: "application/json", schema: GEMINI_SCHEMA },
    generation_config: { max_output_tokens: 1500 },
  });
  return JSON.parse(interaction.output_text ?? "{}");
}

export async function generateReply(r: ChatRequest, provider: Provider = config.textProvider): Promise<ChatReply> {
  const raw = provider === "claude" ? await withClaude(r) : await withGemini(r);
  const reply = tidyReply(raw);
  if (!reply) throw new Error("empty-reply");
  return reply;
}
