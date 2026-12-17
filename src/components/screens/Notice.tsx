"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { BottomBar, Page, PrimaryButton, TopBar } from "../ui";
import { CheckCard } from "./Intro";

const ITEMS = [
  {
    icon: "🤖",
    title: "상대는 AI예요",
    body: "실제 사람이 아니에요. 대화는 AI가 만들어요.",
  },
  {
    icon: "💌",
    title: "먼저 연락하기도 해요",
    body: "상대가 먼저 문자를 보내기도 하고, 바쁠 때는 답이 늦을 수 있어요.",
  },
  {
    icon: "🔒",
    title: "민감한 정보는 보내지 마세요",
    body: "주민번호, 비밀번호, 계좌·카드번호, 정확한 집 주소는 보내지 마세요.",
  },
  {
    icon: "💔",
    title: "헤어지는 방법",
    body: "채팅에서 \"헤어지자\"라고 하면 상대가 붙잡을 수 있어요. 그래도 한 번 더 헤어지자고 하면, 상대도 마음을 받아들이고 관계가 정리돼요. 설정의 \"관계 종료\"는 붙잡기 없이 바로 끝내요. 대화는 7일 동안 보관 후 삭제돼요.",
  },
];

/** 8) 안내 화면: 한 번 읽고 확인해야 채팅으로 넘어간다. 설정에서 다시 볼 수 있다. */
export function Notice() {
  const { state, update, go } = useStore();
  const revisit = state.noticeAccepted;
  const [checked, setChecked] = useState(revisit);

  const confirm = () => {
    if (revisit) return go("settings");
    // 톡방은 빈 상태로 열리고, 들어가면 상대가 첫 선톡을 보낸다.
    update({
      noticeAccepted: true,
      messages: [],
      greeted: false,
      nickname: "",
      userAge: null,
      callName: "",
      ageStage: "none",
      nickAsked: false,
      userMsgCount: 0,
      relationship: "dating",
      breakupStep: 0,
      pleadCount: 0,
    });
    go("chatIntro");
  };

  return (
    <Page>
      <TopBar title="시작하기 전에" onBack={() => go(revisit ? "settings" : "personality")} />
      <div className="relative flex-1 px-5 pt-2">
        <h1 className="text-[26px] leading-snug">
          {revisit ? "치즈루 이용 안내" : "꼭 알아 두세요"}
        </h1>
        <ul className="mt-5 flex flex-col gap-3 pb-4">
          {ITEMS.map((it) => (
            <li key={it.title} className="flex gap-3 rounded-2xl border-2 border-white bg-white/85 p-4 shadow-[0_3px_0_#e8cf98]">
              <span className="pebble flex h-11 w-11 shrink-0 items-center justify-center rounded-[52%_48%_55%_45%/50%_55%_45%_50%] text-[22px]">{it.icon}</span>
              <div>
                <p className="font-display text-[17px]">{it.title}</p>
                <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">{it.body}</p>
              </div>
            </li>
          ))}
        </ul>
        {!revisit && (
          <div className="mb-4">
            <CheckCard checked={checked} onChange={setChecked}>
              모두 읽고 이해했어요
            </CheckCard>
          </div>
        )}
      </div>
      <BottomBar>
        <PrimaryButton disabled={!checked} onClick={confirm}>
          {revisit ? "닫기" : "확인하고 대화 시작"}
        </PrimaryButton>
      </BottomBar>
    </Page>
  );
}
