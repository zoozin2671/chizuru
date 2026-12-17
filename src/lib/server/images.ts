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
  const interaction = await gemini().interactions.create({
    model: config.imageModel,
    input: [{ type: "text", text: prompt }],
    response_format: {
      type: "image",
      mime_type: opts.transparent ? "image/png" : "image/jpeg",
      aspect_ratio: opts.aspect ?? "1:1",
      image_size: "1K",
      ...(opts.transparent ? { background: "transparent" } : {}),
    },
  });
  const img = interaction.output_image;
  if (!img?.data) throw new Error("no-image");
  return { mime: img.mime_type ?? (opts.transparent ? "image/png" : "image/jpeg"), base64: img.data };
}
