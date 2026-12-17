// API 호출 보호: 초대 코드 확인 + 아주 단순한 횟수 제한 (서버 인스턴스마다 따로 센다)
import "server-only";
import { timingSafeEqual } from "node:crypto";
import { config } from "./config";

export const ACCESS_HEADER = "x-chizuru-code";

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkAccess(req: Request): Response | null {
  if (!config.accessCode) return null;
  const got = req.headers.get(ACCESS_HEADER) ?? "";
  if (!same(got, config.accessCode)) {
    return Response.json({ error: "access", message: "초대 코드가 필요해요." }, { status: 401 });
  }
  return null;
}

const hits = new Map<string, number[]>();

/** windowMs 안에 limit번 넘게 부르면 막는다 */
export function rateLimit(req: Request, key: string, limit: number, windowMs: number): Response | null {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const id = `${key}:${ip}`;
  const now = Date.now();
  const list = (hits.get(id) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= limit) {
    return Response.json({ error: "rate", message: "잠시 후에 다시 해 주세요." }, { status: 429 });
  }
  list.push(now);
  hits.set(id, list);
  return null;
}

export async function readJson<T>(req: Request, maxBytes = 20_000): Promise<T | null> {
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
