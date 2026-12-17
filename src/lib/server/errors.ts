// AI 제공사 오류를 사람이 읽을 수 있게 짧게 정리한다 (키 값은 오류 문구에 들어 있지 않다).
import "server-only";

export function describeError(e: unknown): string {
  const err = e as { status?: number; code?: number; message?: string; body?: unknown; error?: { message?: string } };
  const status = err?.status ?? err?.code;
  // 구글 SDK는 body(문자열)에, Anthropic SDK는 error.message에 실제 문구가 있다
  let msg =
    (typeof err?.body === "string" && err.body) ||
    (typeof err?.error?.message === "string" && err.error.message) ||
    err?.message ||
    String(e);
  // 구글 오류는 JSON 문자열 안에 진짜 문구가 들어 있는 경우가 많다
  const m = msg.match(/"message"\s*:\s*"((?:[^"\\]|\\.)+)"/);
  if (m) msg = m[1].replace(/\\"/g, '"');
  const reason = (typeof err?.body === "string" && err.body.match(/"reason"\s*:\s*"([A-Z_]+)"/)?.[1]) || "";
  if (reason) msg = `${msg} (${reason})`;
  msg = msg.replace(/AIza[0-9A-Za-z_-]{10,}/g, "[key]").replace(/sk-ant-[0-9A-Za-z_-]+/g, "[key]");
  return `${status ? `${status} ` : ""}${msg}`.slice(0, 300);
}
