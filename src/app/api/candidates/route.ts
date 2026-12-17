// 후보 4명의 설정 만들기. 키가 없으면 예시 데이터로 대신한다.
import { mockDrafts } from "@/lib/engine/mockDrafts";
import type { CandidateRequest } from "@/lib/engine/prompts";
import { cleanUserRequest, stripBanned } from "@/lib/engine/safety";
import { hasText } from "@/lib/server/config";
import { describeError } from "@/lib/server/errors";
import { checkAccess, rateLimit, readJson } from "@/lib/server/guard";
import { generateProfiles } from "@/lib/server/profiles";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function str(v: unknown, max: number) {
  return typeof v === "string" ? v.slice(0, max) : "";
}

/** 화면에서 온 값을 믿지 않고 모양과 길이를 다시 맞춘다 */
function normalize(body: Partial<CandidateRequest> | null): CandidateRequest | null {
  if (!body || (body.gender !== "female" && body.gender !== "male")) return null;
  const appearance: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(body.appearance ?? {}).slice(0, 20)) {
    if (Array.isArray(v)) appearance[str(k, 20)] = v.slice(0, 8).map((x) => str(x, 20)).filter(Boolean);
  }
  return {
    gender: body.gender,
    anime: (Array.isArray(body.anime) ? body.anime : []).slice(0, 5).map((a) => ({
      name: str(a?.name, 60),
      series: str(a?.series, 80),
      description: stripBanned(str(a?.description, 600)),
    })),
    appearance,
    request: cleanUserRequest(body.request),
    basedOn: body.basedOn
      ? { name: str(body.basedOn.name, 10), visual: stripBanned(str(body.basedOn.visual, 700)) }
      : null,
    avoidNames: (Array.isArray(body.avoidNames) ? body.avoidNames : []).slice(-16).map((n) => str(n, 10)),
  };
}

export async function POST(req: Request) {
  const denied = checkAccess(req) ?? rateLimit(req, "candidates", 12, 60 * 60 * 1000);
  if (denied) return denied;

  const input = normalize(await readJson<Partial<CandidateRequest>>(req));
  if (!input) return Response.json({ error: "bad-request" }, { status: 400 });

  if (!hasText()) {
    return Response.json({ mode: "mock", candidates: mockDrafts(input) });
  }
  try {
    const candidates = await generateProfiles(input);
    return Response.json({ mode: "live", candidates });
  } catch (e) {
    console.error("[candidates]", e);
    return Response.json(
      { error: "generate", message: "후보를 만들지 못했어요. 잠시 후 다시 해 주세요.", detail: describeError(e) },
      { status: 502 },
    );
  }
}
