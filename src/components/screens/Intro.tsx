"use client";

import { useEffect, useState } from "react";
import { IMG } from "@/lib/assets";
import { makeCandidates } from "@/lib/mock";
import { nextAfterSplash, useStore } from "@/lib/store";
import type { AppState, Screen } from "@/lib/types";
import { BottomBar, cx, Page, PrimaryButton, TopBar } from "../ui";

/* eslint-disable @next/next/no-img-element -- 정적 내보내기라 일반 img를 쓴다 */

/** 1) 회사 로고 스플래시: 요소별로 차례로 나타난 뒤 자동으로 넘어간다 */
export function Splash() {
  const { state, go, hydrated } = useStore();
  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => go(nextAfterSplash(state)), 2600);
    return () => clearTimeout(t);
    // 스플래시는 한 번만 넘기면 되므로 state 변화는 무시한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);
  return (
    <Page bg="bg-white" clouds={false} className="items-center justify-center">
      <div className="flex flex-col items-center">
        <img
          src={IMG.zsHex}
          alt=""
          className="anim-hex w-[104px] drop-shadow-[4px_6px_3px_rgba(0,0,0,0.22)]"
        />
        <div className="relative mt-5">
          <img
            src={IMG.zsText}
            alt="ZOOZIN SOFT"
            className="anim-rise w-[196px] [animation-delay:0.45s]"
          />
          <img src={IMG.zsPlus} alt="" className="anim-plus absolute -right-[22px] -top-[15px] w-[24px]" />
        </div>
        <p className="anim-rise mt-4 text-[15px] font-bold tracking-[0.45em] text-ink [animation-delay:0.75s]">
          주진 소프트
        </p>
      </div>
    </Page>
  );
}

const JUMPS: { screen: Screen; label: string }[] = [
  { screen: "age", label: "성인 확인" },
  { screen: "gender", label: "연인 선택" },
  { screen: "appearance", label: "외형 설문" },
  { screen: "candidates", label: "후보 4명" },
  { screen: "personality", label: "성격 설정" },
  { screen: "notice", label: "안내" },
  { screen: "chatIntro", label: "채팅 시작" },
  { screen: "settings", label: "설정" },
];

function Sparkle({ className, delay = 0 }: { className: string; delay?: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className={cx("animate-twinkle pointer-events-none absolute", className)}
      style={{ animationDelay: `${delay}s` }}
    >
      <path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0 Z" fill="#fff8c4" />
    </svg>
  );
}

/** 2) 로그인: 레퍼런스 이미지 구성 그대로. 실제 로그인은 하지 않는다. */
export function Login() {
  const { go, update, state } = useStore();
  const [jumpOpen, setJumpOpen] = useState(false);
  const start = () => go(state.ageConfirmed ? "gender" : "age");

  const jump = (s: Screen) => {
    update((cur) => fillForJump(cur, s));
    go(s);
  };

  const btn =
    "anim-rise h-[50px] w-full rounded-xl text-[16px] font-semibold backdrop-blur-[2px] transition active:scale-[0.98]";

  return (
    <Page bg="bg-[#7cc8ef]" clouds={false} className="overflow-hidden">
      {/* 배경: 아주 느리게 확대·축소 */}
      <img src={IMG.beach} alt="" className="animate-slow-zoom absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/0 via-black/0 to-black/10" />

      <div className="pt-safe relative flex flex-1 flex-col items-center px-8">
        <div className="relative mt-[13vh] w-[88%] max-w-[360px]">
          <img src={IMG.logo} alt="치즈루 : 두근두근 연애 시뮬레이션" className="animate-bob w-full drop-shadow-[0_6px_10px_rgba(0,60,110,0.25)]" />
          <Sparkle className="-left-3 top-2 w-4" />
          <Sparkle className="-right-2 -top-1 w-5" delay={0.9} />
          <Sparkle className="bottom-6 -right-3 w-3" delay={1.6} />
        </div>

        <div className="mt-auto mb-4 flex w-[76%] max-w-[300px] flex-col gap-3">
          <button onClick={start} className={cx(btn, "bg-[#fee500]/85 text-[#191919] [animation-delay:0.15s]")}>
            카카오로 시작하기
          </button>
          <button onClick={start} className={cx(btn, "bg-[#1f2a33]/80 text-white [animation-delay:0.25s]")}>
            Apple로 시작하기
          </button>
          <button onClick={start} className={cx(btn, "bg-white/75 text-[#1f2a33] [animation-delay:0.35s]")}>
            로그인 없이 시작하기
          </button>
          <button onClick={() => setJumpOpen(true)} className="anim-rise mx-auto py-1 text-[12px] text-white/90 underline [animation-delay:0.5s] [text-shadow:0_1px_2px_rgba(0,0,0,0.4)]">
            시안 화면 바로가기
          </button>
        </div>
        <div className="pb-safe">
          <img src={IMG.zsWide} alt="ZOOZIN SOFT" className="mb-2 w-[118px] rounded-md bg-white/70 px-2 py-1" />
        </div>
      </div>

      {jumpOpen && (
        <Sheet onClose={() => setJumpOpen(false)} title="시안 화면 바로가기">
          <div className="grid grid-cols-2 gap-2">
            {JUMPS.map((j) => (
              <button
                key={j.screen}
                onClick={() => jump(j.screen)}
                className="h-12 rounded-xl border-2 border-white bg-[#fff7e3] text-[14px] shadow-[0_3px_0_#e8cf98] active:translate-y-0.5"
              >
                {j.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-ink-soft">
            로그인 버튼은 모양만 있어요. 건너뛴 단계의 값은 예시로 채워져요. 처음부터 보려면 설정 &gt; 처음부터 다시 보기.
          </p>
        </Sheet>
      )}
    </Page>
  );
}

export const DEFAULT_PERSONALITY: NonNullable<AppState["personality"]> = {
  mainTrait: "다정",
  subTrait: "장난꾸러기",
  sliders: {},
  speech: "반말",
  job: "UX 디자이너",
  lifestyle: "보통",
  hobbies: ["카페 투어", "게임"],
  name: "서윤",
  age: 26,
  birthday: "1999-04-12",
};

function fillForJump(cur: AppState, s: Screen): Partial<AppState> {
  const order: Screen[] = ["age", "gender", "appearance", "candidates", "personality", "notice", "chatIntro", "settings"];
  const idx = order.indexOf(s);
  const patch: Partial<AppState> = {};
  if (idx >= 1) patch.ageConfirmed = true;
  if (idx >= 2 && !cur.gender) patch.gender = "female";
  const gender = patch.gender ?? cur.gender ?? "female";
  if (idx >= 4 && !cur.partner) patch.partner = makeCandidates(gender, 0, undefined)[0];
  if (idx >= 5 && !cur.personality) {
    const p = patch.partner ?? cur.partner!;
    patch.personality = { ...DEFAULT_PERSONALITY, name: p.name, age: p.age, job: p.job };
    if (!cur.userName) patch.userName = "주진";
  }
  if (idx >= 6) {
    patch.noticeAccepted = true;
    if (cur.messages.length === 0) patch.greeted = false;
  }
  return patch;
}

export function Sheet({
  children,
  onClose,
  title,
}: {
  children: React.ReactNode;
  onClose: () => void;
  title: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0a3550]/35" onClick={onClose}>
      <div
        className="animate-fade-up pb-safe w-full max-w-[430px] rounded-t-[28px] border-t-4 border-white bg-[#fffaf0] px-5 pt-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-sand-deep" />
        <h3 className="font-display mb-4 text-[20px] text-ink">{title}</h3>
        {children}
      </div>
    </div>
  );
}

function CheckCard({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label
      className={cx(
        "flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-white/90 p-4 shadow-[0_3px_0_#e8cf98] transition",
        checked ? "border-rose-brand" : "border-white",
      )}
    >
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        className={cx(
          "flex h-7 w-7 shrink-0 items-center justify-center text-[14px] text-white transition",
          checked ? "pebble-on" : "pebble",
        )}
        style={{ borderRadius: "55% 45% 52% 48% / 58% 52% 48% 42%" }}
      >
        {checked && "✓"}
      </span>
      <span className="text-[15px] font-medium">{children}</span>
    </label>
  );
}
export { CheckCard };

/** 3) 만 18세 이상 확인 (자기 신고) */
export function AgeGate() {
  const { go, update } = useStore();
  const [checked, setChecked] = useState(false);
  return (
    <Page>
      <TopBar onBack={() => go("login")} />
      <div className="relative flex-1 px-6 pt-6">
        <div className="pebble-on mb-5 flex h-16 w-16 items-center justify-center rounded-[48%_52%_45%_55%/55%_45%_55%_45%] font-display text-[22px]">
          18+
        </div>
        <h1 className="text-[28px] leading-snug">
          만 18세 이상만
          <br />
          이용할 수 있어요
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
          치즈루는 연인과의 대화를 다루는 성인용 앱이에요. 등장하는 연인도 모두 성인이에요.
        </p>
        <div className="mt-8">
          <CheckCard checked={checked} onChange={setChecked}>
            저는 만 18세 이상입니다
          </CheckCard>
        </div>
      </div>
      <BottomBar>
        <PrimaryButton
          disabled={!checked}
          onClick={() => {
            update({ ageConfirmed: true });
            go("gender");
          }}
        >
          확인
        </PrimaryButton>
        <PrimaryButton variant="ghost" className="mt-1 h-11" onClick={() => go("underage")}>
          만 18세 미만이에요
        </PrimaryButton>
      </BottomBar>
    </Page>
  );
}

export function Underage() {
  const { go } = useStore();
  return (
    <Page className="items-center justify-center px-8 text-center">
      <p className="text-[40px]">🐚</p>
      <h1 className="mt-4 text-[24px]">이용할 수 없어요</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">치즈루는 만 18세 이상만 쓸 수 있는 앱이에요.</p>
      <PrimaryButton variant="outline" className="mt-10 max-w-[240px]" onClick={() => go("login")}>
        처음으로
      </PrimaryButton>
    </Page>
  );
}

/** 4) 여자친구 / 남자친구 선택 */
export function GenderSelect() {
  const { go, update, state } = useStore();
  const [pick, setPick] = useState(state.gender);
  const options = [
    { v: "female" as const, label: "여자친구", desc: "다정한 그녀와 연애해요", emoji: "👩🏻", tint: "from-[#ffe1e6] to-[#fff6e0]" },
    { v: "male" as const, label: "남자친구", desc: "설레는 그와 연애해요", emoji: "👨🏻", tint: "from-[#d6f2ff] to-[#fff6e0]" },
  ];
  return (
    <Page>
      <TopBar onBack={() => go("login")} step={{ now: 1, total: 5 }} />
      <div className="relative flex-1 px-6 pt-4">
        <h1 className="text-[28px] leading-snug">
          어떤 연인을
          <br />
          만나고 싶어요?
        </h1>
        <p className="mt-2 text-[14px] text-ink-soft">연인은 한 명만 만들 수 있어요.</p>
        <div className="mt-8 grid grid-cols-2 gap-4">
          {options.map((o, i) => (
            <button
              key={o.v}
              onClick={() => setPick(o.v)}
              className={cx(
                "flex aspect-[3/4] flex-col items-center justify-center gap-2 border-4 bg-gradient-to-b p-4 transition active:scale-[0.97]",
                o.tint,
                pick === o.v
                  ? "border-rose-brand shadow-[0_6px_0_#0a77a6,0_14px_24px_-8px_rgba(10,119,166,0.5)]"
                  : "border-white shadow-[0_5px_0_#e8cf98]",
              )}
              style={{ borderRadius: i === 0 ? "46% 54% 40% 60% / 34% 34% 66% 66%" : "54% 46% 60% 40% / 34% 34% 66% 66%" }}
            >
              <span className="text-[52px]">{o.emoji}</span>
              <span className="font-display text-[20px]">{o.label}</span>
              <span className="text-[12px] text-ink-soft">{o.desc}</span>
            </button>
          ))}
        </div>
      </div>
      <BottomBar>
        <PrimaryButton
          disabled={!pick}
          onClick={() => {
            update({ gender: pick, partner: null, candidateRound: 0 });
            go("appearance");
          }}
        >
          다음
        </PrimaryButton>
      </BottomBar>
    </Page>
  );
}
