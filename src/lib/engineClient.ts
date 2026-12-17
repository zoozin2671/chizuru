"use client";
// 화면에서 캐릭터 생성 서버를 부르는 함수들.
// 서버가 없거나(정적 미리보기) 키가 없으면 예시 모드로 자연스럽게 넘어간다.
import { lookFor } from "./engine/look";
import { mockDrafts } from "./engine/mockDrafts";
import type { ChatReply, ChatRequest } from "./engine/chat";
import type { CandidateRequest, ProfileDraft } from "./engine/prompts";
import type { Candidate } from "./types";

const API = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api`;

export type EngineMode = "live" | "mock" | "preview";

export class AccessError extends Error {
  constructor() {
    super("access");
  }
}

async function post<T>(path: string, body: unknown, code: string): Promise<{ status: number; data: T | null }> {
  const res = await fetch(`${API}/${path}/`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-chizuru-code": code },
    body: JSON.stringify(body),
  });
  const isJson = res.headers.get("content-type")?.includes("application/json");
  return { status: res.status, data: isJson ? ((await res.json()) as T) : null };
}

export interface CandidatesResult {
  mode: EngineMode;
  candidates: Candidate[];
}

let seq = 0;
function toCandidate(d: ProfileDraft, i: number): Candidate {
  seq += 1;
  return {
    id: `c${Date.now().toString(36)}-${seq}`,
    name: d.name,
    age: d.age,
    job: d.job,
    summary: d.summary,
    tags: d.tags,
    visual: d.visual,
    ...lookFor(d.visual, i),
  };
}

/** 후보 4명의 설정 만들기 */
export async function fetchCandidates(req: CandidateRequest, code: string): Promise<CandidatesResult> {
  let r: Awaited<ReturnType<typeof post<{ mode?: EngineMode; candidates?: ProfileDraft[]; message?: string }>>>;
  try {
    r = await post("candidates", req, code);
  } catch {
    // 서버가 없는 정적 미리보기
    return { mode: "preview", candidates: mockDrafts(req).map(toCandidate) };
  }
  if (r.status === 401) throw new AccessError();
  if (r.status === 404 || r.status === 405 || !r.data) {
    return { mode: "preview", candidates: mockDrafts(req).map(toCandidate) };
  }
  if (r.status !== 200 || !r.data.candidates) throw new Error(r.data.message ?? "후보를 만들지 못했어요.");
  return { mode: r.data.mode ?? "live", candidates: r.data.candidates.map(toCandidate) };
}

/** 후보 한 명의 그림. 키가 없으면 null (자리 표시 그림을 그대로 씀) */
export async function fetchPortrait(c: Candidate, gender: "female" | "male", code: string): Promise<string | null> {
  const r = await post<{ image?: string; message?: string }>("portrait", { kind: "candidate", gender, visual: c.visual }, code);
  if (r.status === 401) throw new AccessError();
  if (r.status !== 200) throw new Error(r.data?.message ?? "그림을 만들지 못했어요.");
  return r.data?.image ? shrink(r.data.image, 640) : null;
}

/** 로그인 화면 캐릭터 그림 (관리 화면에서만 사용). 원본 PNG 그대로 돌려준다. */
export async function fetchLoginCast(castId: string, code: string): Promise<string | null> {
  const r = await post<{ image?: string; message?: string; detail?: string }>("portrait", { kind: "login", castId }, code);
  if (r.status === 401) throw new AccessError();
  if (r.status !== 200) {
    const base = r.data?.message ?? `그림을 만들지 못했어요. (HTTP ${r.status})`;
    throw new Error(r.data?.detail ? `${base} 원인: ${r.data.detail}` : base);
  }
  return r.data?.image ?? null;
}

export type ChatProvider = "gemini" | "claude";

export interface ChatResult extends ChatReply {
  mode: "live";
  provider: ChatProvider;
}

/**
 * 연인의 답장. 키가 없거나 서버가 없으면 null (화면이 예시 대본으로 답한다).
 * 실패하면 오류를 던진다 (화면은 예시 대본으로 넘어가고, 작업실은 원인을 보여 준다).
 */
export async function fetchChatReply(req: ChatRequest, code: string, provider?: ChatProvider): Promise<ChatResult | null> {
  let r: Awaited<ReturnType<typeof post<Omit<Partial<ChatResult>, "mode"> & { mode?: string; message?: string; detail?: string }>>>;
  try {
    r = await post("chat", { ...req, provider }, code);
  } catch {
    return null;
  }
  if (r.status === 401) throw new AccessError();
  if (r.status === 404 || r.status === 405 || !r.data || r.data.mode === "mock") return null;
  if (r.status !== 200 || !r.data.messages) {
    const base = r.data.message ?? `답장을 만들지 못했어요. (HTTP ${r.status})`;
    throw new Error(r.data.detail ? `${base} 원인: ${r.data.detail}` : base);
  }
  return {
    mode: "live",
    provider: (r.data.provider as ChatProvider) ?? "gemini",
    messages: r.data.messages,
    memory: r.data.memory ?? [],
  };
}

export interface EngineStatus {
  text: boolean;
  image: boolean;
  needsCode: boolean;
  imageModel?: string;
  textProvider?: string;
  textModel?: string;
  chat?: Record<ChatProvider, { ready: boolean; model: string }>;
}

export async function fetchStatus(): Promise<EngineStatus | null> {
  try {
    const res = await fetch(`${API}/status/`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/** 기기에 저장할 수 있게 그림을 작은 JPEG로 줄인다 (1장 약 60~100KB) */
export function shrink(dataUrl: string, max: number): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.86));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
