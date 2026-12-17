"use client";
// 만든 사람 전용 작업 화면: AI 연결 상태 확인 + 채팅 모델 비교 + 로그인 화면 캐릭터 그리기.
// 주소: /studio  (앱 안에서 이동하는 버튼은 없음)
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import { LOGIN_CAST } from "@/lib/engine/prompts";
import { AccessError, fetchLoginCast, fetchStatus } from "@/lib/engineClient";
import { ChatCompare } from "./ChatCompare";

type Status = Awaited<ReturnType<typeof fetchStatus>>;

export default function Studio() {
  const [status, setStatus] = useState<Status | undefined>(undefined);
  const [code, setCode] = useState(() =>
    typeof window === "undefined" ? "" : (localStorage.getItem("chizuru-studio-code") ?? ""),
  );
  const [images, setImages] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetchStatus().then(setStatus);
  }, []);

  const draw = async (id: string) => {
    localStorage.setItem("chizuru-studio-code", code);
    setBusy((b) => ({ ...b, [id]: true }));
    setMsg("");
    try {
      const img = await fetchLoginCast(id, code);
      if (img) setImages((m) => ({ ...m, [id]: img }));
      else setMsg("그림 키(GEMINI_API_KEY)가 아직 연결되지 않았어요.");
    } catch (e) {
      setMsg(e instanceof AccessError ? "초대 코드가 맞지 않아요." : (e as Error).message);
    } finally {
      setBusy((b) => ({ ...b, [id]: false }));
    }
  };

  const ok = (v?: boolean) => (v ? "연결됨 ✅" : "아직 없음 ❌");

  return (
    <main className="mx-auto min-h-dvh max-w-[760px] bg-[#f6fbff] px-5 py-8 text-[15px] text-ink">
      <h1 className="text-[24px]">치즈루 작업실</h1>
      <p className="mt-1 text-ink-soft">AI 키 연결을 확인하고, 채팅 AI를 비교하고, 로그인 화면 캐릭터를 그리는 곳이에요.</p>

      <section className="mt-6 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-[17px]">AI 연결 상태</h2>
        {status === undefined ? (
          <p className="mt-2 text-ink-soft">확인 중…</p>
        ) : status === null ? (
          <p className="mt-2 text-coral">서버에 연결되지 않았어요. (정적 미리보기에서는 쓸 수 없어요. Vercel 주소에서 열어 주세요.)</p>
        ) : (
          <ul className="mt-2 space-y-1">
            <li>
              설정 글 ({status.textProvider === "claude" ? "Claude, ANTHROPIC_API_KEY" : "Gemini, GEMINI_API_KEY"}): {ok(status.text)}{" "}
              {status.textModel && <span className="text-ink-soft">· 모델 {status.textModel}</span>}
            </li>
            <li>그림 (Gemini, GEMINI_API_KEY): {ok(status.image)} {status.imageModel && <span className="text-ink-soft">· 모델 {status.imageModel}</span>}</li>
            <li>초대 코드 (CHIZURU_ACCESS_CODE): {status.needsCode ? "설정됨 ✅" : "없음 ⚠️ 누구나 호출할 수 있어요"}</li>
          </ul>
        )}
        <label className="mt-4 block text-[13px] text-ink-soft">
          초대 코드
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-[16px]"
            autoCapitalize="off"
          />
        </label>
      </section>

      <ChatCompare code={code} status={status} />

      <section className="mt-6 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-[17px]">로그인 화면 캐릭터 4명</h2>
        <p className="mt-1 text-[13px] text-ink-soft">
          한 장에 약 50원. 마음에 들 때까지 다시 그려도 돼요. 다 되면 &quot;저장&quot;을 눌러 파일 4개를 채팅에 올려 주세요.
          그림 귀퉁이에 Gemini 로고(별 모양)가 찍혔는지도 꼭 봐 주세요.
        </p>
        {msg && <p className="mt-2 text-coral">{msg}</p>}
        <div className="mt-4 grid grid-cols-2 gap-4">
          {LOGIN_CAST.map((m, i) => (
            <div key={m.id} className="rounded-xl border border-line p-2">
              <div className="flex aspect-[2/3] items-center justify-center overflow-hidden rounded-lg bg-[repeating-conic-gradient(#eef3f7_0_25%,#fff_0_50%)] bg-[length:20px_20px]">
                {images[m.id] ? (
                  <img src={images[m.id]} alt={`캐릭터 ${i + 1}`} className="h-full w-full object-contain" />
                ) : (
                  <span className="text-[13px] text-ink-soft">{busy[m.id] ? "그리는 중… (10~30초)" : "아직 없음"}</span>
                )}
              </div>
              <p className="mt-2 text-[12px] leading-snug text-ink-soft">
                {i + 1}번 ({m.side === "left" ? "왼쪽" : "오른쪽"}) {m.visual.replace("adult woman, ", "")}
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  disabled={busy[m.id]}
                  onClick={() => draw(m.id)}
                  className="h-10 flex-1 rounded-lg bg-rose-brand text-white disabled:opacity-50"
                >
                  {images[m.id] ? "다시 그리기" : "그리기"}
                </button>
                {images[m.id] && (
                  <a
                    href={images[m.id]}
                    download={`chizuru-${m.id}.png`}
                    className="flex h-10 flex-1 items-center justify-center rounded-lg border border-rose-brand text-rose-brand"
                  >
                    저장
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
