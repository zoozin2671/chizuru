"use client";

import { useEffect, useState } from "react";
import { nextAfterSplash, useStore } from "@/lib/store";
import type { AppState, Screen } from "@/lib/types";
import { makeCandidates, seedMessages } from "@/lib/mock";
import { Logo } from "../Avatar";
import { BottomBar, cx, MockBadge, Page, PrimaryButton, TopBar } from "../ui";

/** 1) 회사 로고 스플래시: 1.8초 뒤 자동으로 넘어간다 */
export function Splash() {
  const { state, go, hydrated } = useStore();
  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => go(nextAfterSplash(state)), 1800);
    return () => clearTimeout(t);
    // 스플래시는 한 번만 넘기면 되므로 state 변화는 무시한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);
  return (
    <Page bg="bg-white" className="items-center justify-center">
      <div className="animate-fade-up flex flex-col items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ink text-[22px] font-black tracking-tight text-white">
          JJ
        </div>
        <p className="text-[15px] font-bold tracking-[0.25em] text-ink">JUJIN SOFT</p>
        <p className="text-[12px] text-ink-soft">주진 소프트</p>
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
  { screen: "chatList", label: "채팅 목록" },
  { screen: "settings", label: "설정" },
];

/** 2) 로그인: 모양만 있고 실제 로그인은 하지 않는다 */
export function Login() {
  const { go, update, state } = useStore();
  const [jumpOpen, setJumpOpen] = useState(false);
  const start = () => go(state.ageConfirmed ? "gender" : "age");

  const jump = (s: Screen) => {
    // 시안 확인용 바로가기: 빈 화면이 안 나오도록 필요한 값을 예시로 채운다.
    update((cur) => fillForJump(cur, s));
    go(s);
  };

  return (
    <Page className="bg-gradient-to-b from-[#fff0f4] to-cream">
      <div className="pt-safe flex flex-1 flex-col items-center justify-center px-8">
        <Logo className="animate-heartbeat h-20 w-20" />
        <h1 className="mt-5 text-[30px] font-extrabold tracking-tight text-ink">치즈루</h1>
        <p className="mt-1 text-[15px] text-ink-soft">두근두근 연애 시뮬레이션</p>
        <p className="mt-6 text-center text-[14px] leading-relaxed text-ink-soft">
          내가 고른 모습과 성격으로 만든
          <br />
          나만의 연인과 문자해 보세요
        </p>
      </div>
      <BottomBar>
        <div className="flex flex-col gap-2.5">
          <button
            onClick={start}
            className="h-[52px] w-full rounded-2xl bg-[#fee500] text-[15px] font-semibold text-[#191919] active:scale-[0.98]"
          >
            카카오로 시작하기
          </button>
          <button
            onClick={start}
            className="h-[52px] w-full rounded-2xl bg-black text-[15px] font-semibold text-white active:scale-[0.98]"
          >
             Apple로 계속하기
          </button>
          <PrimaryButton variant="outline" onClick={start}>
            로그인 없이 시작하기
          </PrimaryButton>
          <p className="mt-1 text-center text-[12px] text-ink-soft">
            <MockBadge /> 지금은 버튼 모양만 있어요. 어떤 버튼을 눌러도 같은 화면으로 넘어가요.
          </p>
          <button onClick={() => setJumpOpen(true)} className="mx-auto py-2 text-[12px] text-ink-soft underline">
            시안 화면 바로가기
          </button>
        </div>
      </BottomBar>

      {jumpOpen && (
        <Sheet onClose={() => setJumpOpen(false)} title="시안 화면 바로가기">
          <div className="grid grid-cols-2 gap-2">
            {JUMPS.map((j) => (
              <button
                key={j.screen}
                onClick={() => jump(j.screen)}
                className="h-12 rounded-xl border border-line bg-white text-[14px] active:bg-rose-soft"
              >
                {j.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-ink-soft">
            건너뛴 단계의 값은 예시로 채워져요. 처음부터 보려면 설정 &gt; 처음부터 다시 보기.
          </p>
        </Sheet>
      )}
    </Page>
  );
}


export const DEFAULT_PERSONALITY: AppState["personality"] = {
  mainTrait: "다정",
  subTrait: "장난꾸러기",
  sliders: {},
  speech: "반말",
  nickname: "자기",
  job: "UX 디자이너",
  lifestyle: "보통",
  city: "라온시 (도심)",
  hobbies: ["카페 투어", "게임"],
  name: "서윤",
  age: 26,
  birthday: "1999-04-12",
};

function fillForJump(cur: AppState, s: Screen): Partial<AppState> {
  const order: Screen[] = ["age", "gender", "appearance", "candidates", "personality", "notice", "chatList", "settings"];
  const idx = order.indexOf(s);
  const patch: Partial<AppState> = {};
  if (idx >= 1) patch.ageConfirmed = true;
  if (idx >= 2 && !cur.gender) patch.gender = "female";
  const gender = patch.gender ?? cur.gender ?? "female";
  if (idx >= 4 && !cur.partner) patch.partner = makeCandidates(gender, 0, undefined)[0];
  if (idx >= 5 && !cur.personality) {
    const p = patch.partner ?? cur.partner!;
    patch.personality = { ...DEFAULT_PERSONALITY!, name: p.name, age: p.age, job: p.job };
  }
  if (idx >= 6) {
    patch.noticeAccepted = true;
    if (cur.messages.length === 0) {
      const name = (patch.personality ?? cur.personality)?.name ?? "서윤";
      patch.messages = seedMessages(name, "자기");
    }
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/35" onClick={onClose}>
      <div
        className="animate-fade-up pb-safe w-full max-w-[430px] rounded-t-3xl bg-cream px-5 pt-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink/15" />
        <h3 className="mb-4 text-[17px] font-semibold">{title}</h3>
        {children}
      </div>
    </div>
  );
}

/** 3) 만 18세 이상 확인 (자기 신고) */
export function AgeGate() {
  const { go, update } = useStore();
  const [checked, setChecked] = useState(false);
  return (
    <Page>
      <TopBar onBack={() => go("login")} />
      <div className="flex-1 px-6 pt-6">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-soft text-[20px] font-bold text-rose-deep">
          18+
        </div>
        <h1 className="text-[24px] font-bold leading-snug">
          만 18세 이상만
          <br />
          이용할 수 있어요
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
          치즈루는 연인과의 대화를 다루는 성인용 앱이에요. 등장하는 연인도 모두 성인이에요.
        </p>
        <label
          className={cx(
            "mt-8 flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4 transition",
            checked ? "border-rose-brand" : "border-line",
          )}
        >
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#ff5c8a]"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />
          <span className="text-[15px] font-medium">저는 만 18세 이상입니다</span>
        </label>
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
        <PrimaryButton variant="ghost" className="mt-1 h-11 text-[14px]" onClick={() => go("underage")}>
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
      <p className="text-[40px]">🙏</p>
      <h1 className="mt-4 text-[20px] font-bold">이용할 수 없어요</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
        치즈루는 만 18세 이상만 쓸 수 있는 앱이에요.
      </p>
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
    { v: "female" as const, label: "여자친구", desc: "다정한 그녀와 연애해요", emoji: "👩🏻" },
    { v: "male" as const, label: "남자친구", desc: "설레는 그와 연애해요", emoji: "👨🏻" },
  ];
  return (
    <Page>
      <TopBar onBack={() => go("login")} step={{ now: 1, total: 5 }} />
      <div className="flex-1 px-6 pt-4">
        <h1 className="text-[24px] font-bold leading-snug">
          어떤 연인을
          <br />
          만나고 싶어요?
        </h1>
        <p className="mt-2 text-[14px] text-ink-soft">연인은 한 명만 만들 수 있어요.</p>
        <div className="mt-8 grid grid-cols-2 gap-3">
          {options.map((o) => (
            <button
              key={o.v}
              onClick={() => setPick(o.v)}
              className={cx(
                "flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-3xl border-2 bg-white p-4 transition active:scale-[0.97]",
                pick === o.v ? "border-rose-brand shadow-[0_8px_24px_rgba(255,92,138,0.2)]" : "border-transparent",
              )}
            >
              <span className="text-[52px]">{o.emoji}</span>
              <span className="text-[18px] font-bold">{o.label}</span>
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
