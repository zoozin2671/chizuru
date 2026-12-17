// 그림 한 장 만들기. kind=candidate: 후보 프로필 사진 / kind=login: 로그인 화면 캐릭터 (배경 투명)
import { LOGIN_CAST, loginCastPrompt, portraitPrompt } from "@/lib/engine/prompts";
import { stripBanned } from "@/lib/engine/safety";
import { hasImage } from "@/lib/server/config";
import { describeError } from "@/lib/server/errors";
import { checkAccess, rateLimit, readJson } from "@/lib/server/guard";
import { generateImage } from "@/lib/server/images";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

interface Body {
  kind?: "candidate" | "login";
  gender?: "female" | "male";
  visual?: string;
  castId?: string;
}

export async function POST(req: Request) {
  // 후보 1회 = 4장. 한 시간에 40장(약 2천 원)까지.
  const denied = checkAccess(req) ?? rateLimit(req, "portrait", 40, 60 * 60 * 1000);
  if (denied) return denied;
  if (!hasImage()) return Response.json({ mode: "mock" });

  const body = await readJson<Body>(req);
  let prompt: string;
  let transparent = false;
  let aspect: "1:1" | "2:3" = "1:1";
  if (body?.kind === "login") {
    const m = LOGIN_CAST.find((c) => c.id === body.castId);
    if (!m) return Response.json({ error: "bad-request" }, { status: 400 });
    prompt = loginCastPrompt(m);
    transparent = true;
    aspect = "2:3";
  } else {
    const visual = stripBanned(typeof body?.visual === "string" ? body.visual.slice(0, 700) : "");
    if (!visual || (body?.gender !== "female" && body?.gender !== "male")) {
      return Response.json({ error: "bad-request" }, { status: 400 });
    }
    prompt = portraitPrompt(body.gender, visual);
  }

  try {
    const img = await generateImage(prompt, { aspect, transparent });
    return Response.json({ mode: "live", image: `data:${img.mime};base64,${img.base64}` });
  } catch (e) {
    console.error("[portrait]", e);
    return Response.json({ error: "generate", message: "그림을 만들지 못했어요.", detail: describeError(e) }, { status: 502 });
  }
}
