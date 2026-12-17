"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Portrait } from "../Avatar";
import { TabBar } from "../TabBar";
import { EarnCredits } from "../Credits";
import { CreditBadge, CreditIcon, cx, MockBadge, Page, PrimaryButton, TopBar } from "../ui";
import { Sheet } from "./Intro";

function Row({
  label,
  sub,
  onClick,
  right,
  danger,
}: {
  label: string;
  sub?: string;
  onClick?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-black/5">
      <div className="flex-1">
        <p className={cx("text-[15px]", danger && "text-coral")}>{label}</p>
        {sub && <p className="mt-0.5 text-[12px] text-ink-soft">{sub}</p>}
      </div>
      {right ?? <span className="text-ink-soft/50">›</span>}
    </button>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <p className="font-display mb-1.5 px-5 text-[14px] text-ink-soft">{title}</p>
      <div className="mx-4 divide-y divide-line overflow-hidden rounded-2xl border-2 border-white bg-white/90 shadow-[0_3px_0_#e8cf98]">{children}</div>
    </section>
  );
}

/** 11) 설정 */
export function Settings() {
  const { state, update, go, reset } = useStore();
  const [confirm, setConfirm] = useState<null | "end" | "reset" | "new" | "earn">(null);
  const [notify, setNotify] = useState(state.notifyAsked);
  const partner = state.partner;
  const p = state.personality;
  const [now] = useState(() => Date.now());
  const days = Math.max(1, Math.floor((now - (state.messages[0]?.time ?? now)) / 86_400_000) + 1);
  const isBreakup = state.relationship === "breakup";

  return (
    <Page>
      <header className="pt-safe sticky top-0 z-10">
        <div className="flex h-14 items-center px-5">
          <h1 className="text-[26px]">설정</h1>
        </div>
      </header>

      <div className="relative flex-1 pb-6">
        {partner && (
          <div className="mx-4 mb-6 flex items-center gap-4 rounded-3xl border-2 border-white bg-white/90 p-4 shadow-[0_3px_0_#e8cf98]">
            <Portrait c={partner} size={64} rounded="rounded-[24px]" />
            <div className="flex-1">
              <p className="text-[18px] font-bold">
                {p?.name ?? partner.name} <span className="text-[14px] font-normal text-ink-soft">{p?.age ?? partner.age}세</span>
              </p>
              <p className="text-[13px] text-ink-soft">
                {p?.job ?? partner.job} · {p?.mainTrait}
                {p?.subTrait ? `+${p.subTrait}` : ""}
              </p>
              <p className="mt-1 text-[13px] font-semibold text-rose-deep">
                {isBreakup ? "이별한 상태" : `만난 지 D+${days}`}
              </p>
            </div>
          </div>
        )}

        <Group title="크레딧">
          <div className="flex items-center gap-3 px-4 py-4">
            <CreditIcon size={40} />
            <div className="flex-1">
              <p className="text-[13px] text-ink-soft">보유 크레딧</p>
              <p className="font-display text-[26px] leading-tight text-[#9a6b00]">{state.credits}</p>
            </div>
            <CreditBadge credits={state.credits} />
          </div>
          <Row label="크레딧 모으기" sub="화면에 표시된 글자를 입력하면 5크레딧" onClick={() => setConfirm("earn")} />
        </Group>

        <Group title="알림">
          <Row
            label="문자 알림 받기"
            sub="아이폰은 홈 화면에 추가한 앱에서만 받을 수 있어요"
            onClick={() => {
              setNotify(!notify);
              update({ notifyAsked: true });
            }}
            right={
              <span className={cx("relative h-7 w-12 rounded-full transition", notify ? "bg-seaglass" : "bg-line")}>
                <span className={cx("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all", notify ? "left-[22px]" : "left-0.5")} />
              </span>
            }
          />
        </Group>

        <Group title="우리 사이">
          <Row label="치즈루가 기억하는 나" sub="기억을 보고 지우거나 고칠 수 있어요" onClick={() => go("memories")} />
          <Row label="이용 안내 다시 보기" onClick={() => go("notice")} />
          {isBreakup ? (
            <Row label="새 연인 만들기" sub="이전 연인과의 대화는 바로 삭제돼요" onClick={() => setConfirm("new")} />
          ) : (
            <Row label="관계 종료" sub="붙잡기 없이 바로 끝나요" danger onClick={() => setConfirm("end")} />
          )}
        </Group>

        <Group title="앱 정보">
          <Row label="내 기기 ID" sub="로그인 대신 이 기기를 구분하는 값이에요" right={<span className="text-[12px] text-ink-soft">{state.deviceId.slice(0, 8)}</span>} />
          <Row label="버전" right={<MockBadge>UI 시안 v0.1</MockBadge>} />
          <Row label="처음부터 다시 보기" sub="시안 확인용: 모든 값을 지우고 로고부터 시작해요" onClick={() => setConfirm("reset")} />
        </Group>
      </div>
      <TabBar active="settings" />

      {confirm === "earn" && (
        <Sheet title="크레딧 모으기" onClose={() => setConfirm(null)}>
          <EarnCredits />
          <PrimaryButton variant="ghost" className="mb-1" onClick={() => setConfirm(null)}>
            닫기
          </PrimaryButton>
        </Sheet>
      )}

      {confirm === "end" && (
        <Sheet title="정말 관계를 끝낼까요?" onClose={() => setConfirm(null)}>
          <p className="text-[14px] leading-relaxed text-ink-soft">
            붙잡기 없이 바로 끝나요. 대화와 기억은 7일 동안 보관된 뒤 삭제돼요. 그 사이 상대가 안부를 한 번 보낼 수 있어요.
          </p>
          <PrimaryButton
            variant="danger"
            className="mt-5"
            onClick={() => {
              update((s) => ({
                relationship: "breakup",
                breakupStep: 0,
                pleadCount: 0,
                messages: [
                  ...s.messages,
                  { id: `sys-${Date.now()}`, from: "system", kind: "text", text: "관계가 끝났어요. 대화는 7일 동안 보관돼요.", time: Date.now() },
                ],
              }));
              setConfirm(null);
              go("chatRoom");
            }}
          >
            관계 종료
          </PrimaryButton>
          <PrimaryButton variant="ghost" className="mt-1" onClick={() => setConfirm(null)}>
            취소
          </PrimaryButton>
        </Sheet>
      )}

      {confirm === "new" && (
        <Sheet title="새 연인을 만들까요?" onClose={() => setConfirm(null)}>
          <p className="text-[14px] leading-relaxed text-ink-soft">이전 연인과의 대화와 기억은 바로 삭제돼요.</p>
          <PrimaryButton
            className="mt-5"
            onClick={() => {
              update({
                gender: null,
                anime: [],
                appearance: {},
                partner: null,
                personality: null,
                noticeAccepted: false,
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
              setConfirm(null);
              go("gender");
            }}
          >
            새 연인 만들기
          </PrimaryButton>
          <PrimaryButton variant="ghost" className="mt-1" onClick={() => setConfirm(null)}>
            취소
          </PrimaryButton>
        </Sheet>
      )}

      {confirm === "reset" && (
        <Sheet title="처음부터 다시 볼까요?" onClose={() => setConfirm(null)}>
          <p className="text-[14px] leading-relaxed text-ink-soft">이 기기에 저장된 시안 진행 상황이 모두 지워져요.</p>
          <PrimaryButton
            className="mt-5"
            onClick={() => {
              setConfirm(null);
              reset();
            }}
          >
            처음부터
          </PrimaryButton>
          <PrimaryButton variant="ghost" className="mt-1" onClick={() => setConfirm(null)}>
            취소
          </PrimaryButton>
        </Sheet>
      )}
    </Page>
  );
}

/** 설정 > 치즈루가 기억하는 나 */
export function Memories() {
  const { state, update, go } = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  return (
    <Page>
      <TopBar title="치즈루가 기억하는 나" onBack={() => go("settings")} />
      <div className="relative flex-1 px-4 pt-2">
        <p className="mb-4 px-1 text-[13px] leading-relaxed text-ink-soft">
          대화에서 기억한 내용이에요. 잘못 기억했거나 지우고 싶은 건 고치거나 삭제할 수 있어요.{" "}
          <MockBadge>예시</MockBadge>
        </p>
        <ul className="flex flex-col gap-2">
          {state.memories.map((m) => (
            <li key={m.id} className="rounded-2xl border-2 border-white bg-white/90 p-3.5 shadow-[0_3px_0_#e8cf98]">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 shrink-0 rounded-md bg-rose-soft px-1.5 py-0.5 text-[11px] text-rose-deep">{m.tag}</span>
                {editing === m.id ? (
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    className="min-w-0 flex-1 border-b border-rose-brand bg-transparent text-[16px] outline-none"
                  />
                ) : (
                  <p className="flex-1 text-[15px]">{m.text}</p>
                )}
              </div>
              <div className="mt-2 flex justify-end gap-3 text-[13px]">
                {editing === m.id ? (
                  <button
                    className="font-semibold text-rose-deep"
                    onClick={() => {
                      update((s) => ({ memories: s.memories.map((x) => (x.id === m.id ? { ...x, text: draft } : x)) }));
                      setEditing(null);
                    }}
                  >
                    저장
                  </button>
                ) : (
                  <button
                    className="text-ink-soft"
                    onClick={() => {
                      setEditing(m.id);
                      setDraft(m.text);
                    }}
                  >
                    고치기
                  </button>
                )}
                <button
                  className="text-coral"
                  onClick={() => update((s) => ({ memories: s.memories.filter((x) => x.id !== m.id) }))}
                >
                  삭제
                </button>
              </div>
            </li>
          ))}
          {state.memories.length === 0 && <p className="py-10 text-center text-[14px] text-ink-soft">기억이 없어요.</p>}
        </ul>
      </div>
    </Page>
  );
}
