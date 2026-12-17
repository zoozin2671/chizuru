"use client";
// 작업실: 같은 대화를 Gemini와 Claude에 동시에 보내 답장을 나란히 비교한다 (3단계 모델 결정용).

import { useState } from "react";
import { nowText, type ChatLine, type ChatPersona, type ChatRequest } from "@/lib/engine/chat";
import { AccessError, fetchChatReply, type ChatProvider, type EngineStatus } from "@/lib/engineClient";

const PERSONA: ChatPersona = {
  name: "하린",
  gender: "female",
  age: 24,
  job: "UX 디자이너",
  summary: "웃을 때 눈이 휘어지는 다정한 분위기",
  mainTrait: "다정",
  subTrait: "장난꾸러기",
  sliders: { laugh: 75, affection: 75, jealousy: 50 },
  speech: "반말",
  lifestyle: "야행성",
  hobbies: ["카페 투어", "게임", "사진"],
  birthday: "5월 3일",
};

const PROVIDERS: ChatProvider[] = ["gemini", "claude"];
const LABEL: Record<ChatProvider, string> = { gemini: "Gemini", claude: "Claude" };

interface Turn {
  me: string;
  replies: Partial<Record<ChatProvider, { lines?: string[]; error?: string; ms?: number }>>;
}

export function ChatCompare({ code, status }: { code: string; status: EngineStatus | null | undefined }) {
  const [userName, setUserName] = useState("주진");
  const [speechNow, setSpeechNow] = useState<"반말" | "존댓말">("반말");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  /** 각 모델은 자기 답장을 이어서 기억한다 (같은 내 메시지, 서로 다른 답장 기록) */
  const historyFor = (p: ChatProvider, list: Turn[]): ChatLine[] =>
    list.flatMap((t) => [
      { from: "me" as const, text: t.me },
      ...(t.replies[p]?.lines ?? []).map((l) => ({ from: "partner" as const, text: l })),
    ]);

  const send = async () => {
    const me = text.trim();
    if (!me || busy) return;
    setText("");
    setBusy(true);
    const before = turns;
    const idx = before.length;
    setTurns([...before, { me, replies: {} }]);
    await Promise.all(
      PROVIDERS.map(async (p) => {
        const req: ChatRequest = {
          persona: PERSONA,
          userName,
          userAge: null,
          callName: speechNow === "존댓말" ? `${userName}님` : userName,
          speechNow,
          relationship: "dating",
          history: [...historyFor(p, before), { from: "me", text: me }],
          memories: [],
          directive: "",
          now: nowText(),
        };
        const t0 = performance.now();
        let out: { lines?: string[]; error?: string; ms?: number };
        try {
          const r = await fetchChatReply(req, code, p);
          out = r ? { lines: r.messages } : { error: `${LABEL[p]} 키가 연결되지 않았어요.` };
        } catch (e) {
          out = { error: e instanceof AccessError ? "초대 코드가 맞지 않아요." : (e as Error).message };
        }
        out.ms = Math.round(performance.now() - t0);
        setTurns((ts) => ts.map((t, i) => (i === idx ? { ...t, replies: { ...t.replies, [p]: out } } : t)));
      }),
    );
    setBusy(false);
  };

  return (
    <section className="mt-6 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-[17px]">채팅 비교: Gemini vs Claude</h2>
      <p className="mt-1 text-[13px] text-ink-soft">
        같은 말을 두 AI에 동시에 보내요. 연인 설정은 예시(하린, 24세, 다정+장난꾸러기)로 고정이에요. 한 번 보낼 때 두 AI 모두 약 1원 안팎이에요.
      </p>
      {status && status.chat && (
        <p className="mt-2 text-[13px]">
          {PROVIDERS.map((p) => (
            <span key={p} className="mr-3">
              {LABEL[p]}: {status.chat![p].ready ? "연결됨 ✅" : "키 없음 ❌"} <span className="text-ink-soft">({status.chat![p].model})</span>
            </span>
          ))}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-3 text-[13px]">
        <label>
          내 이름{" "}
          <input value={userName} onChange={(e) => setUserName(e.target.value)} className="h-9 w-24 rounded-lg border border-line px-2" />
        </label>
        <label>
          상대 말투{" "}
          <select value={speechNow} onChange={(e) => setSpeechNow(e.target.value as "반말" | "존댓말")} className="h-9 rounded-lg border border-line px-2">
            <option>반말</option>
            <option>존댓말</option>
          </select>
        </label>
        <button onClick={() => setTurns([])} className="h-9 rounded-lg border border-line px-3">
          처음부터
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        {PROVIDERS.map((p) => (
          <div key={p} className="min-h-40 rounded-xl bg-[#e9f6fd] p-2">
            <p className="mb-1 text-center text-[13px] font-semibold">{LABEL[p]}</p>
            {turns.map((t, i) => (
              <div key={i} className="mb-2">
                <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-[#ffe86b] px-3 py-1.5 text-[14px]">{t.me}</p>
                {t.replies[p]?.lines?.map((l, k) => (
                  <p key={k} className="mt-1 w-fit max-w-[85%] rounded-2xl bg-white px-3 py-1.5 text-[14px]">
                    {l}
                  </p>
                ))}
                {t.replies[p]?.error && <p className="mt-1 text-[12px] text-coral">{t.replies[p]!.error}</p>}
                {t.replies[p] ? (
                  <p className="mt-0.5 text-[11px] text-ink-soft">{(t.replies[p]!.ms! / 1000).toFixed(1)}초</p>
                ) : (
                  <p className="mt-1 text-[12px] text-ink-soft">입력 중…</p>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && send()}
          placeholder="두 AI에 보낼 말"
          className="h-11 flex-1 rounded-xl border border-line px-3 text-[16px]"
        />
        <button onClick={send} disabled={busy} className="h-11 rounded-xl bg-[#1f2a33] px-4 text-white disabled:opacity-50">
          보내기
        </button>
      </div>
    </section>
  );
}
