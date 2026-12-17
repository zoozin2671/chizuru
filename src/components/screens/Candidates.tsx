"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { makeCandidates } from "@/lib/mock";
import { REGEN_COST, useStore } from "@/lib/store";
import { Portrait } from "../Avatar";
import { CoinFly, EarnCredits } from "../Credits";
import { BottomBar, CreditBadge, CreditIcon, cx, MockBadge, Page, PrimaryButton, TopBar } from "../ui";
import { Sheet } from "./Intro";

const TILT = ["-rotate-[1.6deg]", "rotate-[1.2deg]", "rotate-[1.4deg]", "-rotate-[1deg]"];

/** 6) 후보 4명 중 고르기 또는 크레딧을 써서 다시 만들기 */
export function Candidates() {
  const { state, update, go } = useStore();
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "retry" | "earn">(null);
  const [request, setRequest] = useState("");
  const [lastRequest, setLastRequest] = useState("");
  const [flying, setFlying] = useState(false);

  const list = useMemo(
    () => makeCandidates(state.gender ?? "female", state.candidateRound, state.appearance.hairColor),
    [state.gender, state.candidateRound, state.appearance.hairColor],
  );

  // 실제로는 이미지 생성에 수십 초가 걸린다. 시안에서는 1.6초만 기다린다.
  useEffect(() => {
    if (flying) return;
    const t = setTimeout(() => setLoading(false), 1600);
    return () => clearTimeout(t);
  }, [state.candidateRound, flying]);

  const enough = state.credits >= REGEN_COST;

  const confirmRegen = () => {
    if (!enough) return;
    setSheet(null);
    setLastRequest(request.trim());
    setRequest("");
    setSelected(null);
    setFlying(true);
    update((s) => ({ credits: s.credits - REGEN_COST }));
  };

  const afterCoin = useCallback(() => {
    setFlying(false);
    setLoading(true);
    update((s) => ({ candidateRound: s.candidateRound + 1 }));
  }, [update]);

  const choose = () => {
    const c = list.find((x) => x.id === selected);
    if (!c) return;
    update({ partner: c, personality: null });
    go("personality");
  };

  return (
    <Page>
      <TopBar
        onBack={() => go("appearance")}
        step={{ now: 4, total: 5 }}
        right={<CreditBadge credits={state.credits} id="credit-badge" />}
      />
      <div className="relative flex-1 px-5 pt-2">
        <h1 className="text-[26px] leading-snug">
          {loading ? "후보를 만들고 있어요" : "마음에 드는 사람을 골라 주세요"}
        </h1>
        <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-soft">
          <MockBadge /> 그림은 자리 표시예요. 2단계에서 AI 이미지로 바뀌어요.
        </p>
        {lastRequest && !loading && (
          <p className="mt-2 rounded-xl bg-white/70 px-3 py-2 text-[13px] text-rose-deep">
            요청 반영: &quot;{lastRequest}&quot;
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 pb-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className={cx("aspect-[4/5] animate-pulse rounded-lg border-[6px] border-white bg-gradient-to-b from-[#c8eefc] to-[#fbeccb] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.3)]", TILT[i])}
                />
              ))
            : list.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => setSelected(c.id)}
                  style={{ animationDelay: `${i * 70}ms` }}
                  className={cx(
                    "animate-fade-up rounded-lg bg-white p-1.5 pb-2.5 text-left transition active:scale-[0.97]",
                    TILT[i],
                    selected === c.id
                      ? "outline outline-4 outline-rose-brand shadow-[0_10px_24px_-6px_rgba(10,119,166,0.55)]"
                      : "shadow-[0_6px_14px_-6px_rgba(0,0,0,0.3)]",
                  )}
                >
                  <div className="relative aspect-square overflow-hidden rounded-[4px]">
                    <Portrait c={c} size="fill" rounded="rounded-none" />
                    {selected === c.id && (
                      <span className="pebble-on absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-[14px]">
                        ✓
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1 px-0.5">
                    {c.tags.map((t) => (
                      <span key={t} className="rounded-full bg-[#e6f6fc] px-2 py-0.5 text-[11px] text-rose-deep">
                        {t}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
        </div>
      </div>
      <BottomBar>
        <div className="grid grid-cols-[2fr_3fr] gap-2">
          <PrimaryButton variant="outline" disabled={loading || flying} onClick={() => setSheet("retry")}>
            다시 만들기
          </PrimaryButton>
          <PrimaryButton disabled={!selected || loading || flying} onClick={choose}>
            이 사람으로 할래요
          </PrimaryButton>
        </div>
      </BottomBar>

      {sheet === "retry" && (
        <Sheet title="후보를 다시 만들까요?" onClose={() => setSheet(null)}>
          <div className="flex items-center gap-3 rounded-2xl border-2 border-white bg-[#fff6d6] p-3.5 shadow-[0_3px_0_#e8cf98]">
            <CreditIcon size={36} />
            <p className="flex-1 text-[15px] leading-snug">
              다시 만들려면 <b className="text-[#9a6b00]">{REGEN_COST}크레딧</b>이 필요해요.
              <br />
              <span className="text-[13px] text-ink-soft">지금 {state.credits}크레딧 있어요</span>
            </p>
          </div>
          {enough ? (
            <>
              <p className="mt-4 text-[14px] text-ink-soft">바라는 점을 한 줄로 적으면 반영해요. 비워 둬도 돼요.</p>
              <input
                value={request}
                onChange={(e) => setRequest(e.target.value)}
                placeholder={selected ? "예: 이 후보에서 눈만 더 크게" : "예: 좀 더 차분한 분위기로"}
                className="mt-2 h-12 w-full rounded-2xl border-2 border-white bg-white px-4 text-[16px] shadow-[0_2px_0_#e8cf98] outline-none focus:border-rose-brand"
              />
              <PrimaryButton className="mt-4" onClick={confirmRegen}>
                {REGEN_COST}크레딧 사용하기
              </PrimaryButton>
            </>
          ) : (
            <>
              <p className="mt-4 text-[14px] text-coral">크레딧이 {REGEN_COST - state.credits} 부족해요.</p>
              <PrimaryButton className="mt-3" onClick={() => setSheet("earn")}>
                크레딧 모으기
              </PrimaryButton>
            </>
          )}
          <PrimaryButton variant="ghost" className="mt-1" onClick={() => setSheet(null)}>
            취소
          </PrimaryButton>
        </Sheet>
      )}

      {sheet === "earn" && (
        <Sheet title="크레딧 모으기" onClose={() => setSheet(null)}>
          <EarnCredits />
          <PrimaryButton variant="outline" className="mb-2 mt-2" onClick={() => setSheet("retry")}>
            다시 만들기로 돌아가기
          </PrimaryButton>
        </Sheet>
      )}

      {flying && <CoinFly targetId="credit-badge" amount={REGEN_COST} onDone={afterCoin} />}
    </Page>
  );
}
