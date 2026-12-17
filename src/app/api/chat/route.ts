// 3단계 채팅: 연인의 답장 만들기. 키가 없으면 mode "mock"을 돌려주고, 화면은 예시 대본으로 답한다.
import { HISTORY_LIMIT, type ChatLine, type ChatRequest } from "@/lib/engine/chat";
import { clampAge } from "@/lib/engine/safety";
import { generateReply, hasProvider, type Provider } from "@/lib/server/chat";
import { config } from "@/lib/server/config";
import { describeError } from "@/lib/server/errors";
import { checkAccess, rateLimit, readJson } from "@/lib/server/guard";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Body = Partial<ChatRequest> & { provider?: string };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const list = (v: unknown, n: number, max: number) =>
  (Array.isArray(v) ? v : []).slice(0, n).map((x) => str(x, max)).filter(Boolean);

/** 화면에서 온 값을 믿지 않고 모양과 길이를 다시 맞춘다 */
function normalize(b: Body | null): ChatRequest | null {
  const p = b?.persona;
  if (!b || !p || (p.gender !== "female" && p.gender !== "male")) return null;
  const sliders: Record<string, number> = {};
  for (const [k, v] of Object.entries(p.sliders ?? {}).slice(0, 20)) {
    if (typeof v === "number" && Number.isFinite(v)) sliders[str(k, 20)] = Math.max(0, Math.min(100, v));
  }
  const history: ChatLine[] = (Array.isArray(b.history) ? b.history : [])
    .slice(-HISTORY_LIMIT)
    .filter((h) => h && (h.from === "me" || h.from === "partner"))
    .map((h) => ({ from: h.from, text: str(h.text, 500) }))
    .filter((h) => h.text);
  const speech = (v: unknown) => (v === "존댓말" ? "존댓말" : "반말") as "반말" | "존댓말";
  const age = Number(b.userAge);
  return {
    persona: {
      name: str(p.name, 10) || "하린",
      gender: p.gender,
      age: clampAge(p.age),
      job: str(p.job, 30),
      summary: str(p.summary, 80),
      mainTrait: str(p.mainTrait, 12),
      subTrait: str(p.subTrait, 12),
      sliders,
      speech: speech(p.speech),
      lifestyle: str(p.lifestyle, 10),
      hobbies: list(p.hobbies, 8, 12),
      birthday: str(p.birthday, 20),
    },
    userName: str(b.userName, 12) || "OO",
    userAge: Number.isFinite(age) && age >= 18 && age <= 99 ? Math.round(age) : null,
    callName: str(b.callName, 16) || `${str(b.userName, 12) || "OO"}님`,
    speechNow: speech(b.speechNow),
    relationship: b.relationship === "breakup" ? "breakup" : "dating",
    history,
    memories: list(b.memories, 20, 80),
    directive: str(b.directive, 800),
    now: str(b.now, 40),
  };
}

export async function POST(req: Request) {
  const denied = checkAccess(req) ?? rateLimit(req, "chat", 300, 60 * 60 * 1000);
  if (denied) return denied;

  const body = await readJson<Body>(req, 60_000);
  const input = normalize(body);
  if (!input) return Response.json({ error: "bad-request" }, { status: 400 });

  const provider: Provider = body?.provider === "claude" || body?.provider === "gemini" ? body.provider : config.textProvider;
  if (!hasProvider(provider)) return Response.json({ mode: "mock", provider });

  try {
    const reply = await generateReply(input, provider);
    return Response.json({ mode: "live", provider, ...reply });
  } catch (e) {
    console.error("[chat]", e);
    return Response.json(
      { error: "generate", message: "답장을 만들지 못했어요.", detail: describeError(e), provider },
      { status: 502 },
    );
  }
}
