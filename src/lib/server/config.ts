// 서버 전용 설정. API 키는 Vercel 환경 변수(또는 내 컴퓨터의 .env.local)에만 넣는다. 코드·채팅에 붙여넣지 않는다.
import "server-only";

export const config = {
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? "",
  geminiKey: process.env.GEMINI_API_KEY ?? "",
  /**
   * 설정 글을 만드는 AI. 2026-12-17 결정: 키 하나로 시작하려고 기본은 Gemini.
   * 3단계에서 Claude와 비교한 뒤 최종 결정. Claude로 바꾸려면 CHIZURU_TEXT_PROVIDER=claude + ANTHROPIC_API_KEY.
   */
  textProvider: (process.env.CHIZURU_TEXT_PROVIDER === "claude" ? "claude" : "gemini") as "gemini" | "claude",
  /** 설정 글 모델 (비워 두면 제공사별 기본값) */
  textModel: process.env.CHIZURU_TEXT_MODEL || "",
  /** 그림 모델. Google이 모델을 바꾸면 이 값만 바꾸면 된다. */
  imageModel: process.env.CHIZURU_IMAGE_MODEL || "gemini-nano-banana-2.1",
  /** 지인끼리만 쓰도록 하는 초대 코드. 비워 두면 누구나 호출할 수 있으니 꼭 넣기. */
  accessCode: process.env.CHIZURU_ACCESS_CODE ?? "",
};

export const DEFAULT_TEXT_MODEL = { gemini: "gemini-3.1-flash-lite", claude: "claude-haiku-5-5" } as const;
export const textModel = () => config.textModel || DEFAULT_TEXT_MODEL[config.textProvider];

export const hasText = () => Boolean(config.textProvider === "claude" ? config.anthropicKey : config.geminiKey);
export const hasImage = () => Boolean(config.geminiKey);
