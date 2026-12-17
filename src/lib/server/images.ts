// 그림 한 장 만들기 (Gemini 이미지 모델, Interactions API)
import "server-only";
import { GoogleGenAI } from "@google/genai";
import { config } from "./config";

let client: GoogleGenAI | null = null;
/** Gemini 클라이언트 (그림·설정 글 공용) */
export const gemini = () => (client ??= new GoogleGenAI({ apiKey: config.geminiKey }));

export interface ImageResult {
  mime: string;
  base64: string;
}

export async function generateImage(
  prompt: string,
  opts: { aspect?: "1:1" | "3:4" | "2:3"; transparent?: boolean } = {},
): Promise<ImageResult> {
  const create = (transparent: boolean) =>
    gemini().interactions.create({
      model: config.imageModel,
      input: [{ type: "text", text: prompt }],
      response_format: {
        type: "image",
        mime_type: transparent ? "image/png" : "image/jpeg",
        aspect_ratio: opts.aspect ?? "1:1",
        image_size: "1K",
        ...(transparent ? { background: "transparent" } : {}),
      },
    });
  let interaction;
  try {
    interaction = await create(Boolean(opts.transparent));
  } catch (e) {
    // 모델이 투명 배경을 지원하지 않으면 흰 배경으로 한 번 더
    const status = (e as { status?: number }).status;
    if (!opts.transparent || status !== 400) throw e;
    console.warn("[image] transparent background rejected, retrying opaque", e);
    interaction = await create(false);
  }
  const img = interaction.output_image;
  if (!img?.data) throw new Error("no-image");
  return { mime: img.mime_type ?? (opts.transparent ? "image/png" : "image/jpeg"), base64: img.data };
}
