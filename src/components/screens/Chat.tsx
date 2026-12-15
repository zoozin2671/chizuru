"use client";

import { useEffect, useRef, useState } from "react";
import { BREAKUP_SCRIPT, REPLY_SCRIPTS } from "@/lib/mock";
import { useStore } from "@/lib/store";
import { fullDate, hm, listTime } from "@/lib/time";
import type { ChatMessage } from "@/lib/types";
import { Portrait } from "../Avatar";
import { TabBar } from "../TabBar";
import { cx, MockBadge, Page } from "../ui";

const uid = () => Math.random().toString(36).slice(2, 10);

// 채팅방을 보고 있는지. 나가 있는 동안 온 답장은 안 읽은 메시지로 쌓인다.
let roomOpen = false;

/** 9) 채팅 목록 (카카오톡 비슷한 모양) */
export function ChatList() {
  const { state, update, go } = useStore();
  const partner = state.partner;
  const name = state.personality?.name ?? partner?.name ?? "";
  const visible = state.messages.filter((m) => m.kind !== "date");
  const last = visible[visible.length - 1];
  const unread = state.messages.filter((m) => m.from === "partner" && !m.read).length;
  const [notifyNote, setNotifyNote] = useState("");

  const askNotify = async () => {
    // 아이폰은 홈 화면에 추가한 앱에서, 버튼을 눌렀을 때만 알림 권한을 물을 수 있다.
    let note = "시안이라 실제 알림은 아직 오지 않아요.";
    if (typeof window !== "undefined" && "Notification" in window) {
      try {
        const r = await Notification.requestPermission();
        note = r === "granted" ? "알림을 허용했어요. 실제 알림은 5단계에서 연결해요." : "알림이 허용되지 않았어요.";
      } catch {
        /* 무시 */
      }
    } else {
      note = "이 브라우저에서는 알림을 쓸 수 없어요. 아이폰은 홈 화면에 추가한 뒤 쓸 수 있어요.";
    }
    setNotifyNote(note);
    update({ notifyAsked: true });
  };

  return (
    <Page bg="bg-white">
      <header className="pt-safe sticky top-0 z-10 bg-white">
        <div className="flex h-14 items-center justify-between px-5">
          <h1 className="text-[22px] font-bold">채팅</h1>
          <MockBadge>UI 시안</MockBadge>
        </div>
      </header>

      {!state.notifyAsked && (
        <div className="mx-4 mb-2 flex items-center gap-3 rounded-2xl bg-rose-soft p-3.5">
          <span className="text-[22px]">🔔</span>
          <div className="flex-1">
            <p className="text-[14px] font-semibold">{name}의 문자를 알림으로 받아요</p>
            <p className="text-[12px] text-ink-soft">앱을 닫아도 연락이 오면 알려줘요</p>
          </div>
          <button onClick={askNotify} className="h-9 rounded-full bg-rose-brand px-3.5 text-[13px] font-semibold text-white">
            알림 받기
          </button>
        </div>
      )}
      {notifyNote && <p className="mx-5 mb-2 text-[12px] text-ink-soft">{notifyNote}</p>}

      <div className="flex-1">
        {partner && (
          <button onClick={() => go("chatRoom")} className="flex w-full items-center gap-3 px-5 py-3 text-left active:bg-black/5">
            <Portrait c={partner} size={52} rounded="rounded-[20px]" />
            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-semibold">
                {name}
                {state.relationship === "breakup" && <span className="ml-1.5 text-[12px] font-normal text-ink-soft">이별</span>}
              </p>
              <p className="truncate text-[14px] text-ink-soft">
                {last ? (last.kind === "photo" ? "사진을 보냈어요" : last.text) : "대화를 시작해 보세요"}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-[12px] text-ink-soft">{last ? listTime(last.time) : ""}</span>
              {unread > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-brand px-1.5 text-[11px] font-bold text-white">
                  {unread}
                </span>
              )}
            </div>
          </button>
        )}
        <p className="px-5 pt-6 text-center text-[12px] text-ink-soft">연인은 한 명만 만날 수 있어요.</p>
      </div>
      <TabBar active="chat" />
    </Page>
  );
}

/** 10) 채팅방: 나눠 보내기, 입력 중 표시, 읽음(1) 표시를 시연한다 */
export function ChatRoom() {
  const { state, update, go } = useStore();
  const partner = state.partner!;
  const name = state.personality?.name ?? partner.name;
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const scriptIdx = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  const add = (m: Omit<ChatMessage, "id" | "time">) =>
    update((s) => ({ messages: [...s.messages, { ...m, id: uid(), time: Date.now() }] }));

  // 방에 들어오면 상대 메시지는 읽음 처리
  useEffect(() => {
    roomOpen = true;
    update((s) => ({ messages: s.messages.map((m) => (m.from === "partner" ? { ...m, read: true } : m)) }));
    // 방을 나가도 답장 예약은 그대로 둔다(나중에 안 읽은 메시지로 도착).
    return () => {
      roomOpen = false;
    };
  }, [update]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [state.messages.length, typing]);

  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));

  /** 말풍선 여러 개를 '입력 중…'과 함께 순서대로 보낸다 */
  const playReply = (lines: string[], after?: () => void) => {
    // 1) 잠시 뒤 읽음(1 사라짐)
    later(1200, () =>
      update((s) => ({ messages: s.messages.map((m) => (m.from === "me" ? { ...m, read: true } : m)) })),
    );
    // 2) 입력 중 → 말풍선 → 입력 중 → 말풍선 …
    let at = 1800;
    lines.forEach((line, i) => {
      const typingMs = 700 + line.length * 70;
      later(at, () => setTyping(true));
      at += typingMs;
      later(at, () => {
        setTyping(false);
        add({ from: "partner", kind: "text", text: line, read: roomOpen });
        if (i === lines.length - 1) after?.();
      });
      at += 500 + Math.random() * 900;
    });
  };

  const send = () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    add({ from: "me", kind: "text", text: t, read: false });
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setTyping(false);

    if (state.relationship === "breakup") {
      if (state.breakupStep === 1 || state.breakupStep === 2) {
        const lines = BREAKUP_SCRIPT.replies[state.breakupStep - 1];
        const nextStep = state.breakupStep + 1;
        playReply(lines, () => update({ breakupStep: nextStep }));
      }
      return;
    }

    if (/헤어지|그만 만나/.test(t)) {
      if (state.pleadCount < 1) {
        playReply(["…갑자기 왜 그래", "내가 뭐 서운하게 했어? 얘기해 주면 안 돼?", "한 번만 다시 생각해 줘 ㅠㅠ"], () =>
          update((s) => ({ pleadCount: s.pleadCount + 1 })),
        );
      } else {
        playReply(["…알겠어", "그동안 고마웠어. 잘 지내"], () => endRelationship());
      }
      return;
    }

    const lines = REPLY_SCRIPTS[scriptIdx.current % REPLY_SCRIPTS.length];
    scriptIdx.current += 1;
    playReply(lines);
  };

  const endRelationship = () =>
    update((s) => ({
      relationship: "breakup",
      breakupStep: 0,
      pleadCount: 0,
      messages: [
        ...s.messages,
        { id: uid(), from: "system", kind: "text", text: "관계가 끝났어요. 대화는 7일 동안 보관돼요.", time: Date.now() },
      ],
    }));

  const simulateCheckIn = () => {
    update({ breakupStep: 1 });
    later(400, () => setTyping(true));
    later(1800, () => {
      setTyping(false);
      add({ from: "partner", kind: "text", text: BREAKUP_SCRIPT.checkIn[0], read: roomOpen });
    });
  };

  const answerReunion = (yes: boolean) => {
    if (yes) {
      add({ from: "me", kind: "text", text: "응… 나도 보고 싶었어", read: false });
      playReply(["진짜?", "다행이다… 이번엔 더 잘할게"], () =>
        update((s) => ({
          relationship: "dating",
          breakupStep: 0,
          messages: [...s.messages, { id: uid(), from: "system", kind: "text", text: "다시 만나기로 했어요 💕", time: Date.now() }],
        })),
      );
    } else {
      add({ from: "me", kind: "text", text: "미안, 그건 어려울 것 같아", read: false });
      playReply(["응 알겠어", "연락 받아줘서 고마웠어"], () => update({ breakupStep: 4 }));
    }
    update({ breakupStep: 9 });
  };

  const msgs = state.messages;
  const isBreakup = state.relationship === "breakup";

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[430px] flex-col bg-chat-bg">
      <header className="pt-safe z-10 bg-chat-bg/95 backdrop-blur">
        <div className="flex h-12 items-center px-2">
          <button aria-label="뒤로" onClick={() => go("chatList")} className="flex h-10 w-10 items-center justify-center">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className="flex-1 text-center">
            <p className="text-[16px] font-semibold">{name}</p>
            {typing && <p className="text-[11px] text-ink-soft">입력 중…</p>}
          </div>
          <button aria-label="설정" onClick={() => go("settings")} className="flex h-10 w-10 items-center justify-center">
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      {isBreakup && (
        <div className="mx-3 mt-1 rounded-2xl bg-white/80 p-3 text-[13px] text-ink-soft">
          이별한 상태예요. 대화와 기억은 7일 뒤 삭제돼요.
          {state.breakupStep === 0 && (
            <button onClick={simulateCheckIn} className="mt-2 block w-full rounded-xl bg-rose-soft py-2 font-semibold text-rose-deep">
              시안: 3일 뒤 안부 문자 받아 보기
            </button>
          )}
        </div>
      )}

      <div className="no-scrollbar flex-1 overflow-y-auto px-3 pb-3 pt-2">
        {msgs.map((m, i) => {
          if (m.kind === "date") {
            return (
              <div key={m.id} className="my-4 flex justify-center">
                <span className="rounded-full bg-black/10 px-3 py-1 text-[12px] text-ink/70">{fullDate(m.time)}</span>
              </div>
            );
          }
          if (m.from === "system") {
            return (
              <div key={m.id} className="my-3 flex justify-center">
                <span className="rounded-full bg-white/70 px-3 py-1 text-[12px] text-ink-soft">{m.text}</span>
              </div>
            );
          }
          const prev = msgs[i - 1];
          const next = msgs[i + 1];
          const firstOfGroup = !prev || prev.from !== m.from || prev.kind === "date";
          const lastOfGroup = !next || next.from !== m.from || hm(next.time) !== hm(m.time);
          const mine = m.from === "me";
          return (
            <div key={m.id} className={cx("flex gap-2", mine ? "justify-end" : "justify-start", firstOfGroup ? "mt-3" : "mt-1")}>
              {!mine && (
                <div className="w-10 shrink-0">
                  {firstOfGroup && <Portrait c={partner} size={40} rounded="rounded-[15px]" />}
                </div>
              )}
              <div className={cx("flex max-w-[72%] flex-col", mine && "items-end")}>
                {!mine && firstOfGroup && <p className="mb-1 text-[12px] text-ink/80">{name}</p>}
                <div className={cx("flex items-end gap-1", mine && "flex-row-reverse")}>
                  {m.kind === "photo" ? (
                    <button
                      onClick={() => setPhoto(m.text)}
                      className="flex h-44 w-40 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl bg-gradient-to-br from-[#f7d9c4] to-[#e9c1d2] text-[12px] text-ink/60"
                    >
                      <span className="text-[30px]">☕</span>
                      사진 자리
                    </button>
                  ) : (
                    <div
                      className={cx(
                        "whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-[15px] leading-snug",
                        mine ? "bg-bubble-me" : "bg-white",
                        firstOfGroup && (mine ? "rounded-tr-md" : "rounded-tl-md"),
                      )}
                    >
                      {m.text}
                    </div>
                  )}
                  <div className={cx("flex shrink-0 flex-col pb-0.5 text-[10px] leading-tight", mine ? "items-end" : "items-start")}>
                    {mine && !m.read && <span className="font-bold text-rose-brand">1</span>}
                    {lastOfGroup && <span className="text-ink/50">{hm(m.time)}</span>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {typing && (
          <div className="mt-3 flex gap-2">
            <Portrait c={partner} size={40} rounded="rounded-[15px]" />
            <div className="flex items-center gap-1 rounded-2xl rounded-tl-md bg-white px-4 py-3">
              {[0, 1, 2].map((d) => (
                <span key={d} className="typing-dot h-1.5 w-1.5 rounded-full bg-ink/60" style={{ animationDelay: `${d * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}

        {isBreakup && state.breakupStep === 3 && !typing && (
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => answerReunion(false)} className="rounded-full bg-white px-4 py-2 text-[14px]">
              미안, 어려울 것 같아
            </button>
            <button onClick={() => answerReunion(true)} className="rounded-full bg-rose-brand px-4 py-2 text-[14px] font-semibold text-white">
              다시 만나자
            </button>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="pb-safe flex items-end gap-2 bg-white px-3 pt-2">
        <button aria-label="사진 보내기 (준비 중)" className="mb-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={isBreakup && state.breakupStep === 0 ? "이별한 상태예요" : "메시지 입력"}
          className="max-h-28 min-h-[40px] flex-1 resize-none rounded-[20px] bg-[#f4f1f6] px-4 py-2.5 text-[16px] leading-tight outline-none"
        />
        <button
          aria-label="보내기"
          onClick={send}
          disabled={!text.trim()}
          className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-brand text-white transition disabled:bg-line disabled:text-ink-soft"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {photo !== null && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-6" onClick={() => setPhoto(null)}>
          <div className="flex aspect-[3/4] w-full max-w-[360px] items-center justify-center rounded-2xl bg-gradient-to-br from-[#f7d9c4] to-[#e9c1d2] text-[60px]">
            ☕
          </div>
          <p className="mt-3 text-[14px] text-white/80">{photo} · 사진 자리 (2단계에서 AI 이미지)</p>
        </div>
      )}
    </div>
  );
}
