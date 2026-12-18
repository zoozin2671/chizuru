"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { IMG } from "@/lib/assets";
import {
  AGE_RETRY_LINES,
  ageReplyLines,
  BREAKUP_SCRIPT,
  greetingLines,
  josa,
  withRago,
  NICK_ASK_AFTER,
  nickAskLines,
  nickReplyLines,
  parseAge,
  SMALL_TALK_TURNS,
  smallTalkLines,
  parseNickname,
  REPLY_SCRIPTS,
  REPLY_SCRIPTS_POLITE,
  STATUS_MESSAGES,
} from "@/lib/mock";
import { DIRECTIVES, HISTORY_LIMIT, MAX_PLEADS, nowText, type ChatRequest } from "@/lib/engine/chat";
import { AccessError, fetchChatReply } from "@/lib/engineClient";
import { useStore } from "@/lib/store";
import { fullDate, hm, listTime } from "@/lib/time";
import type { AppState, ChatMessage } from "@/lib/types";
import { Portrait } from "../Avatar";
import { TabBar } from "../TabBar";
import { cx, MockBadge, Page } from "../ui";

/* eslint-disable @next/next/no-img-element -- 정적 내보내기라 일반 img를 쓴다 */

const uid = () => Math.random().toString(36).slice(2, 10);

/**
 * 답장 타이밍 (밀리초, [최소, 최대] 사이에서 매번 랜덤).
 * 읽음(1 사라짐) → 잠깐 생각 → '입력 중…' → 말풍선 → 다음 말풍선까지 쉼.
 */
const TIMING = {
  /** 읽음까지. 지금은 테스트용 짧은 값. 실제 '바쁜 척'은 아래 BUSY_MODE로 대신한다 */
  readMs: [1000, 20000],
  /** 읽고 나서 '입력 중…'이 뜨기까지 */
  thinkMs: [500, 10000],
  typingBaseMs: [400, 900],
  /** 타자 속도: 글자당 0.2~0.5초 (답장마다 한 번 정해서 그 답장 내내 같은 속도) */
  perCharMs: [200, 500],
  /** 말풍선 하나 입력 중 최대 시간 (아주 긴 말풍선 대비) */
  maxTypingMs: 30000,
  /** 연속 말풍선 사이 쉼 */
  gapMs: [400, 5000],
} as const;

/**
 * TODO(5단계 선톡·푸시): '바쁜 척' — 반드시 넣기로 사용자와 결정함 (2026-12-18).
 * 말풍선마다 랜덤이 아니라, 연인이 '폰을 보는 시간'(채팅방에 들어오는 시점)이 랜덤이다.
 * - 폰을 안 보는 동안 온 메시지는 쌓아 두고, 들어오는 순간 한꺼번에 읽음 처리 후 답장
 * - 안 읽는 시간은 최대 2시간. 집중해서 폰 하는 시간대(연속으로 바로바로 답)와 안 보는 시간대가 번갈아 온다
 * - 생활 패턴(아침형·야행성, 출근·수면 시간), '답장 속도' 슬라이더(칼답~느긋)로 분포를 조절
 * - 사용자가 앱을 닫아도 진행되어야 하므로 서버(예약 작업)+푸시가 필요 → 5단계에서 구현
 * 켜면 TIMING.readMs 대신 아래 값을 쓴다.
 */
export const BUSY_MODE = {
  enabled: false,
  /** 폰을 안 보는 시간 (최대 2시간) */
  awayMs: [5 * 60_000, 2 * 60 * 60_000],
  /** 한 번 폰을 보면 이어서 바로바로 답하는 시간 */
  activeMs: [3 * 60_000, 20 * 60_000],
} as const;
const rand = ([min, max]: readonly [number, number]) => min + Math.random() * (max - min);
const msUntil = (at: number) => Math.max(0, at - Date.now());

/** 예시 기억(시안용 k1~k5)은 AI에 넘기지 않는다 */
const realMemories = (s: AppState) => s.memories.filter((m) => !/^k\d$/.test(m.id)).map((m) => m.text).slice(0, 20);

/** 지금 상태로 AI에 보낼 요청을 만든다. extraMe: 방금 보낸 내 메시지 (아직 상태에 반영되기 전) */
function chatRequest(
  s: AppState,
  opts: { directive: string; extraMe?: string; speechNow?: "반말" | "존댓말"; callName?: string; userAge?: number | null },
): ChatRequest {
  const partner = s.partner!;
  const p = s.personality;
  const history = s.messages
    .filter((m) => (m.from === "me" || m.from === "partner") && m.kind === "text")
    .map((m) => ({ from: m.from as "me" | "partner", text: m.text }));
  if (opts.extraMe) history.push({ from: "me", text: opts.extraMe });
  return {
    persona: {
      name: p?.name ?? partner.name,
      gender: s.gender ?? "female",
      age: p?.age ?? partner.age,
      job: p?.job ?? partner.job,
      summary: partner.summary,
      mainTrait: p?.mainTrait ?? "다정",
      subTrait: p?.subTrait ?? "",
      sliders: p?.sliders ?? {},
      speech: p?.speech ?? "반말",
      lifestyle: p?.lifestyle ?? "보통",
      hobbies: p?.hobbies ?? [],
      birthday: p?.birthday ?? "",
    },
    userName: s.userName || "OO",
    userAge: opts.userAge !== undefined ? opts.userAge : s.userAge,
    callName: opts.callName ?? (s.callName || `${s.userName || "OO"}님`),
    speechNow: opts.speechNow ?? (s.ageStage === "done" ? (p?.speech ?? "반말") : "존댓말"),
    relationship: s.relationship,
    history: history.slice(-HISTORY_LIMIT),
    memories: realMemories(s),
    directive: opts.directive,
    now: nowText(),
  };
}

// 채팅방을 보고 있는지. 나가 있는 동안 온 답장은 안 읽은 메시지로 쌓인다.
let roomOpen = false;
// AI 연결 실패 안내는 앱을 켤 때마다 한 번만
let aiFailNoted = false;

/** 채팅방이 처음 열릴 때의 짧은 연출: 물결이 차오르고 상대 프로필이 떠오른다 */
export function ChatIntro() {
  const { state, go } = useStore();
  const partner = state.partner!;
  const name = state.personality?.name ?? partner.name;
  useEffect(() => {
    const t = setTimeout(() => go("chatRoom"), 3000);
    return () => clearTimeout(t);
  }, [go]);
  return (
    <Page clouds className="items-center justify-center overflow-hidden" bg="bg-beach">
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative">
          <span className="animate-ripple absolute inset-0 rounded-[38px] border-4 border-white" />
          <span className="animate-ripple absolute inset-0 rounded-[38px] border-4 border-white [animation-delay:0.6s]" />
          <div className="anim-hex rounded-[38px] border-4 border-white shadow-[0_10px_24px_-6px_rgba(10,119,166,0.5)]">
            <Portrait c={partner} size={112} rounded="rounded-[34px]" />
          </div>
        </div>
        <p className="anim-rise font-display mt-7 text-[26px] text-ink [animation-delay:0.5s]">{name}</p>
        <p className="anim-rise mt-1 text-[15px] text-ink-soft [animation-delay:0.8s]">{josa(name, "과", "와")}의 채팅방이 열렸어요</p>
        <div className="anim-rise mt-6 flex gap-1.5 [animation-delay:1.1s]">
          {[0, 1, 2].map((d) => (
            <span key={d} className="typing-dot h-2 w-2 rounded-full bg-rose-brand" style={{ animationDelay: `${d * 0.15}s` }} />
          ))}
        </div>
      </div>
      {/* 아래에서 차오르는 물결 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] animate-[wave-rise_1.6s_ease-out_both]">
        <div className="absolute -top-6 left-0 flex w-[200%] animate-[wave-slide_6s_linear_infinite]">
          {[0, 1].map((k) => (
            <svg key={k} viewBox="0 0 400 30" className="h-8 w-1/2" preserveAspectRatio="none">
              <path d="M0 15 Q25 0 50 15 T100 15 T150 15 T200 15 T250 15 T300 15 T350 15 T400 15 V30 H0 Z" fill="#7fd8ec" />
            </svg>
          ))}
        </div>
        <div className="h-full bg-gradient-to-b from-[#7fd8ec] to-[#17a6dc]" />
      </div>
    </Page>
  );
}

/** 카카오톡 비슷한 프로필 화면. 프로필 사진·배경 사진을 눌러 크게 볼 수 있다. */
export function ProfileView({ onClose, onChat }: { onClose: () => void; onChat?: () => void }) {
  const { state } = useStore();
  const partner = state.partner!;
  const name = state.personality?.name ?? partner.name;
  const status = STATUS_MESSAGES[name.length % STATUS_MESSAGES.length];
  const [viewer, setViewer] = useState<null | "photo" | "bg">(null);

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-black">
      <div className="animate-fade-up relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden">
        <button aria-label="배경 사진 보기" onClick={() => setViewer("bg")} className="absolute inset-0">
          <img src={IMG.beach} alt="" className="h-full w-full object-cover" />
          <span className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/0 to-black/65" />
        </button>
        <div className="pt-safe relative flex h-14 items-center px-3">
          <button aria-label="닫기" onClick={onClose} className="flex h-10 w-10 items-center justify-center text-white">
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="relative mt-auto flex flex-col items-center px-6 pb-4">
          <button aria-label="프로필 사진 보기" onClick={() => setViewer("photo")} className="rounded-[38px] border-2 border-white/80">
            <Portrait c={partner} size={104} rounded="rounded-[36px]" />
          </button>
          <p className="mt-3 text-[20px] font-semibold text-white">{name}</p>
          <p className="mt-1 text-[14px] text-white/85">{status}</p>
        </div>
        <div className="pb-safe relative border-t border-white/25 pt-3">
          <div className="flex justify-center">
            <button onClick={onChat ?? onClose} className="flex w-24 flex-col items-center gap-1.5 py-2 text-[12px] text-white">
              <svg width="26" height="26" viewBox="0 0 24 24">
                <path
                  d="M12 4C7 4 3 7.1 3 11c0 2.4 1.5 4.5 3.8 5.8L6 20l3.8-2.2c.7.1 1.4.2 2.2.2 5 0 9-3.1 9-7s-4-7-9-7z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
              </svg>
              1:1 채팅
            </button>
          </div>
        </div>
      </div>

      {viewer && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black" onClick={() => setViewer(null)}>
          <button aria-label="닫기" className="pt-safe absolute left-3 top-3 h-10 w-10 text-white">
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
          {viewer === "photo" ? (
            <div className="aspect-square w-full max-w-[430px]">
              <Portrait c={partner} size="fill" rounded="rounded-none" />
            </div>
          ) : (
            <img src={IMG.beach} alt="배경 사진" className="max-h-full w-full max-w-[430px] object-contain" />
          )}
          <p className="mt-3 text-[13px] text-white/60">
            {viewer === "photo" ? "프로필 사진 자리 (2단계에서 AI 이미지)" : "배경 사진"}
          </p>
        </div>
      )}
    </div>
  );
}

/** 9) 채팅 목록 */
export function ChatList() {
  const { state, update, go } = useStore();
  const partner = state.partner;
  const name = state.personality?.name ?? partner?.name ?? "";
  const visible = state.messages.filter((m) => m.kind !== "date");
  const last = visible[visible.length - 1];
  const unread = state.messages.filter((m) => m.from === "partner" && !m.read).length;
  const [notifyNote, setNotifyNote] = useState("");
  const [profile, setProfile] = useState(false);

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
    <Page>
      <header className="pt-safe sticky top-0 z-10">
        <div className="flex h-14 items-center justify-between px-5">
          <h1 className="text-[26px]">채팅</h1>
          <MockBadge>UI 시안</MockBadge>
        </div>
      </header>

      {!state.notifyAsked && (
        <div className="relative mx-4 mb-2 flex items-center gap-3 rounded-2xl border-2 border-white bg-white/85 p-3.5 shadow-[0_3px_0_#cfe9f3]">
          <span className="text-[22px]">🔔</span>
          <div className="flex-1">
            <p className="text-[14px] font-semibold">{name}의 문자를 알림으로 받아요</p>
            <p className="text-[12px] text-ink-soft">앱을 닫아도 연락이 오면 알려줘요</p>
          </div>
          <button onClick={askNotify} className="btn-sea font-display h-9 rounded-full border-2 border-white px-3.5 text-[14px] text-white">
            알림 받기
          </button>
        </div>
      )}
      {notifyNote && <p className="relative mx-5 mb-2 text-[12px] text-ink-soft">{notifyNote}</p>}

      <div className="relative flex-1 px-3">
        {partner && (
          <div className="flex w-full items-center gap-3 rounded-2xl bg-white/70 px-3 py-3">
            <button aria-label={`${name} 프로필 보기`} onClick={() => setProfile(true)}>
              <Portrait c={partner} size={54} rounded="rounded-[20px]" />
            </button>
            <button onClick={() => go("chatRoom")} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-semibold">
                  {name}
                  {state.relationship === "breakup" && <span className="ml-1.5 text-[12px] font-normal text-ink-soft">이별</span>}
                </p>
                <p className="truncate text-[14px] text-ink-soft">
                  {last ? (last.kind === "photo" ? "사진을 보냈어요" : last.text) : "새로운 채팅방이 열렸어요"}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-[12px] text-ink-soft">{last ? listTime(last.time) : ""}</span>
                {unread > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1.5 text-[11px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </div>
            </button>
          </div>
        )}
        <p className="px-5 pt-6 text-center text-[12px] text-ink-soft">연인은 한 명만 만날 수 있어요.</p>
      </div>
      <TabBar active="chat" />
      {profile && <ProfileView onClose={() => setProfile(false)} onChat={() => go("chatRoom")} />}
    </Page>
  );
}

/** 10) 채팅방: 첫 선톡, 나눠 보내기, 입력 중, 읽음(1), 애칭 정하기, 이별·재회 시연 */
export function ChatRoom() {
  const { state, update, go } = useStore();
  const partner = state.partner!;
  const name = state.personality?.name ?? partner.name;
  const speech = state.personality?.speech ?? "반말";
  const userName = state.userName || "OO";
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [profile, setProfile] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const scriptIdx = useRef(0);
  // 상대가 보내기로 한 말풍선이 모두 끝나는 시각. 새 답장은 그 뒤에 이어 붙인다.
  const queueEndAt = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  const add = useCallback(
    (m: Omit<ChatMessage, "id" | "time">) =>
      update((s) => ({ messages: [...s.messages, { ...m, id: uid(), time: Date.now() }] })),
    [update],
  );
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));

  /** 말풍선 여러 개를 '입력 중…'과 함께 순서대로 보낸다 */
  const playReply = useCallback(
    (lines: string[], after?: () => void, opts?: { startAt?: number; markRead?: boolean }) => {
      const push = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
      if (opts?.markRead !== false) {
        push(1200, () =>
          update((s) => ({ messages: s.messages.map((m) => (m.from === "me" ? { ...m, read: true } : m)) })),
        );
      }
      let at = opts?.startAt ?? 1800;
      // 이번 답장의 타자 속도 (글자당 55~95ms). 사람마다·때마다 조금씩 다르게.
      const perChar = rand(TIMING.perCharMs);
      lines.forEach((line, i) => {
        const typingMs = Math.min(TIMING.maxTypingMs, rand(TIMING.typingBaseMs) + line.length * perChar);
        push(at, () => setTyping(true));
        at += typingMs;
        push(at, () => {
          setTyping(false);
          add({ from: "partner", kind: "text", text: line, read: roomOpen });
          if (i === lines.length - 1) after?.();
        });
        at += rand(TIMING.gapMs);
      });
      return at;
    },
    [add, update],
  );

  /**
   * AI로 답장을 만든다. 키가 없거나(예시 모드) 실패하면 준비된 예시 대본(fallback)으로 답한다.
   * 기다리는 동안 내 메시지를 읽음 처리하고 '입력 중…'을 띄운다.
   */
  const respond = useCallback(
    async (req: ChatRequest, fallback: string[], after?: () => void, opts?: { markRead?: boolean }) => {
      const asked = Date.now();
      // 읽기까지 걸리는 시간, 읽고 나서 답장을 쓰기 시작할 때까지의 시간을 매번 랜덤으로
      const readMs = rand(TIMING.readMs);
      const thinkMs = rand(TIMING.thinkMs);
      const readTimer = setTimeout(() => {
        if (opts?.markRead !== false) {
          update((s) => ({ messages: s.messages.map((m) => (m.from === "me" ? { ...m, read: true } : m)) }));
        }
      }, readMs);
      const typingTimer = setTimeout(() => setTyping(true), readMs + thinkMs);
      timers.current.push(readTimer, typingTimer);
      let lines = fallback;
      try {
        const r = await fetchChatReply(req, state.accessCode);
        if (r) {
          lines = r.messages;
          if (r.memory.length) {
            update((s) => ({
              memories: [...r.memory.map((text) => ({ id: uid(), text, tag: "대화" })), ...s.memories].slice(0, 60),
            }));
          }
        }
      } catch (e) {
        if (e instanceof AccessError) {
          lines = ["(초대 코드가 필요해요. 후보 만들기 화면에서 코드를 넣어 주세요.)"];
        } else {
          console.warn("[chat] 예시 대본으로 답해요:", e);
          if (!aiFailNoted) {
            aiFailNoted = true;
            add({ from: "system", kind: "text", text: "AI 연결에 실패해서 예시 답장으로 대신해요. 작업실(/studio)에서 원인을 볼 수 있어요." });
          }
        }
      }
      // 너무 빨리 답이 오면 사람처럼 조금 기다렸다가 보낸다. 앞선 답장이 남아 있으면 그 뒤에 이어 붙인다.
      const waited = Date.now() - asked;
      const minStart = Math.max(0, readMs + thinkMs - waited);
      const queued = msUntil(queueEndAt.current);
      const start = queued > 0 ? queued + 700 : minStart;
      queueEndAt.current = Date.now() + playReply(lines, after, { startAt: start, markRead: false });
    },
    [playReply, update, add, state.accessCode],
  );

  // 방에 들어오면 상대 메시지는 읽음 처리. 처음 열린 방이면 상대가 먼저 인사한다.
  const greetStarted = useRef(false);
  useEffect(() => {
    roomOpen = true;
    update((s) => ({ messages: s.messages.map((m) => (m.from === "partner" ? { ...m, read: true } : m)) }));
    if (!state.greeted && !greetStarted.current) {
      greetStarted.current = true;
      update((s) => ({
        greeted: true,
        messages: [
          ...s.messages,
          { id: uid(), from: "system", kind: "date", text: "", time: Date.now() },
          { id: uid(), from: "system", kind: "text", text: `${josa(name, "과", "와")}의 대화가 시작됐어요`, time: Date.now() },
        ],
      }));
      update({ ageStage: "smalltalk", callName: `${userName}님`, userMsgCount: 0 });
      void respond(
        chatRequest(state, { directive: DIRECTIVES.greeting(userName), speechNow: "존댓말", callName: `${userName}님` }),
        greetingLines(userName),
        undefined,
        { markRead: false },
      );
    }
    return () => {
      roomOpen = false;
    };
    // 방에 들어올 때 한 번만 실행
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [state.messages.length, typing]);

  const send = () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    add({ from: "me", kind: "text", text: t, read: false });
    const count = state.userMsgCount + 1;
    update({ userMsgCount: count });
    // AI 답장 (실패하면 예시 대본). 상대가 아직 보내는 중이면 그 말이 끝난 뒤에 이어서 답한다.
    const ask = (directive: string, fallback: string[], after?: () => void, extra?: Partial<Parameters<typeof chatRequest>[1]>) =>
      void respond(chatRequest(state, { directive, extraMe: t, ...extra }), fallback, after);

    if (state.relationship === "breakup") {
      if (state.breakupStep === 1 || state.breakupStep === 2) {
        const lines = BREAKUP_SCRIPT.replies[state.breakupStep - 1];
        const nextStep = state.breakupStep + 1;
        ask(DIRECTIVES.afterBreakup, lines, () => update({ breakupStep: nextStep }));
      }
      return;
    }

    if (/헤어지|그만 만나/.test(t)) {
      // 붙잡기는 최대 2번. 그 뒤에는 이별을 받아들인다 (이별 결정은 항상 최종).
      if (state.pleadCount < MAX_PLEADS) {
        const n = state.pleadCount + 1;
        update({ pleadCount: n });
        ask(DIRECTIVES.plead(n, MAX_PLEADS), ["…갑자기 왜 그래", "내가 뭐 서운하게 했어? 얘기해 주면 안 돼?", "한 번만 다시 생각해 줘 ㅠㅠ"]);
      } else {
        ask(DIRECTIVES.acceptBreakup, ["…알겠어", "네 마음 받아들일게. 그동안 고마웠어"], () => endRelationship());
      }
      return;
    }

    // 첫 대화: 바로 나이를 묻지 않고 가벼운 안부를 먼저 주고받는다
    if (state.ageStage === "smalltalk" || state.ageStage === "none") {
      const step = Math.min(count, SMALL_TALK_TURNS);
      if (step >= SMALL_TALK_TURNS) update({ ageStage: "asking" });
      ask(step >= SMALL_TALK_TURNS ? DIRECTIVES.askAge : DIRECTIVES.smallTalk, smallTalkLines(step, userName));
      return;
    }

    // 첫 대화: 나이를 듣고 호칭과 말투를 정한다
    if (state.ageStage === "asking") {
      const age = parseAge(t);
      if (age === null) {
        ask(DIRECTIVES.ageRetry, AGE_RETRY_LINES);
        return;
      }
      const { lines, callName } = ageReplyLines({
        speech,
        partnerGender: state.gender ?? "female",
        partnerName: name,
        partnerAge: state.personality?.age ?? partner.age,
        userName,
        userAge: age,
      });
      // 상태는 바로 바꾸고(내가 이어서 보내도 유지), 답장은 순서대로 보여준다
      update((s) => ({
        ageStage: "done",
        userAge: age,
        callName,
        userMsgCount: 0,
        memories: [{ id: uid(), text: `나이 ${age}살, '${callName}'${withRago(callName).slice(callName.length)} 부르기로 함`, tag: "호칭" }, ...s.memories],
      }));
      ask(DIRECTIVES.ageDecided(age, callName, speech, lines), lines, undefined, { speechNow: speech, callName, userAge: age });
      return;
    }

    // 애칭: 물어본 뒤 내 다음 답을 애칭으로 쓴다
    if (state.nickAsked && !state.nickname) {
      const nick = parseNickname(t) || "자기";
      update((s) => ({
        nickname: nick,
        callName: nick,
        memories: [{ id: uid(), text: `애칭: '${nick}'${withRago(nick).slice(nick.length)} 불러 주길 원함`, tag: "애칭" }, ...s.memories],
      }));
      ask(DIRECTIVES.nicknameSet(nick), nickReplyLines(speech, nick), undefined, { callName: nick });
      return;
    }

    const scripts = speech === "존댓말" ? REPLY_SCRIPTS_POLITE : REPLY_SCRIPTS;
    const lines = scripts[scriptIdx.current % scripts.length];
    scriptIdx.current += 1;
    // 애칭: 시안에서는 호칭을 정한 뒤 내가 3번 더 말하면 상대가 먼저 물어본다
    if (state.ageStage === "done" && !state.nickname && !state.nickAsked && count >= NICK_ASK_AFTER) {
      update({ nickAsked: true });
      const call = state.callName || `${userName}님`;
      ask(DIRECTIVES.askNickname(call), [...lines.slice(0, 2), ...nickAskLines(speech, call)]);
      return;
    }
    ask("", lines);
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
    update({ breakupStep: 9 });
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
  };

  const msgs = state.messages;
  const isBreakup = state.relationship === "breakup";

  return (
    <div className="bg-sea-chat mx-auto flex h-dvh w-full max-w-[430px] flex-col">
      <header className="pt-safe z-10 bg-[#c6ecfd]/90 backdrop-blur">
        <div className="flex h-12 items-center px-2">
          <button aria-label="뒤로" onClick={() => go("chatList")} className="flex h-10 w-10 items-center justify-center">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button onClick={() => setProfile(true)} className="flex-1 text-center">
            <p className="font-display text-[18px]">{name}</p>
            {typing && <p className="-mt-0.5 text-[11px] text-ink-soft">입력 중…</p>}
          </button>
          <button aria-label="설정" onClick={() => go("settings")} className="flex h-10 w-10 items-center justify-center">
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      {isBreakup && (
        <div className="mx-3 mt-1 rounded-2xl border-2 border-white bg-white/85 p-3 text-[13px] text-ink-soft">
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
                <span className="rounded-full bg-[#0a77a6]/15 px-3 py-1 text-[12px] text-ink/70">{fullDate(m.time)}</span>
              </div>
            );
          }
          if (m.from === "system") {
            return (
              <div key={m.id} className="animate-fade-up my-3 flex justify-center">
                <span className="rounded-full bg-white/75 px-3 py-1 text-[12px] text-ink-soft">{m.text}</span>
              </div>
            );
          }
          const prev = msgs[i - 1];
          const next = msgs[i + 1];
          const firstOfGroup = !prev || prev.from !== m.from || prev.kind === "date";
          const lastOfGroup = !next || next.from !== m.from || hm(next.time) !== hm(m.time);
          const mine = m.from === "me";
          return (
            <div key={m.id} className={cx("animate-fade-up flex gap-2", mine ? "justify-end" : "justify-start", firstOfGroup ? "mt-3" : "mt-1")}>
              {!mine && (
                <div className="w-10 shrink-0">
                  {firstOfGroup && (
                    <button aria-label={`${name} 프로필 보기`} onClick={() => setProfile(true)}>
                      <Portrait c={partner} size={40} rounded="rounded-[15px]" />
                    </button>
                  )}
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
                        "whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-[15px] leading-snug shadow-[0_1px_0_rgba(10,119,166,0.12)]",
                        mine ? "bg-bubble-me" : "bg-white",
                        firstOfGroup && (mine ? "rounded-tr-md" : "rounded-tl-md"),
                      )}
                    >
                      {m.text}
                    </div>
                  )}
                  <div className={cx("flex shrink-0 flex-col pb-0.5 text-[10px] leading-tight", mine ? "items-end" : "items-start")}>
                    {mine && !m.read && <span className="font-bold text-coral">1</span>}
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
            <button onClick={() => answerReunion(true)} className="btn-sea rounded-full px-4 py-2 text-[14px] font-semibold text-white">
              다시 만나자
            </button>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="pb-safe flex items-end gap-2 bg-white/95 px-3 pt-2">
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
          className="max-h-28 min-h-[40px] flex-1 resize-none rounded-[20px] bg-[#eef8fc] px-4 py-2.5 text-[16px] leading-tight outline-none"
        />
        <button
          aria-label="보내기"
          onClick={send}
          disabled={!text.trim()}
          className="btn-sea mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition disabled:bg-none disabled:bg-line disabled:text-ink-soft disabled:shadow-none"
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
      {profile && <ProfileView onClose={() => setProfile(false)} />}
    </div>
  );
}
