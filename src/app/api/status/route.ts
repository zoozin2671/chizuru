// 지금 AI 키가 연결되어 있는지 화면에 알려 준다 (키 값 자체는 절대 보내지 않음)
import { chatModel, hasProvider } from "@/lib/server/chat";
import { config, hasImage, hasText, textModel } from "@/lib/server/config";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({
    text: hasText(),
    image: hasImage(),
    needsCode: Boolean(config.accessCode),
    imageModel: config.imageModel,
    textProvider: config.textProvider,
    textModel: textModel(),
    chat: {
      gemini: { ready: hasProvider("gemini"), model: chatModel("gemini") },
      claude: { ready: hasProvider("claude"), model: chatModel("claude") },
    },
  });
}
