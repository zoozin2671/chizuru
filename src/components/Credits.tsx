"use client";

import { useEffect, useState } from "react";
import { EARN_PHRASE } from "@/lib/mock";
import { EARN_REWARD, useStore } from "@/lib/store";
import { CreditBadge, CreditIcon, cx, PrimaryButton } from "./ui";

/** 크레딧 모으기 (시안): 화면에 표시된 글자를 그대로 입력하면 5크레딧 */
export function EarnCredits() {
  const { state, update } = useStore();
  const [text, setText] = useState("");
  const [result, setResult] = useState<"ok" | "wrong" | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const submit = () => {
    if (text.trim() === EARN_PHRASE) {
      update((s) => ({ credits: s.credits + EARN_REWARD }));
      setResult("ok");
      setText("");
    } else {
      setResult("wrong");
      setShakeKey((k) => k + 1);
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-[14px] text-ink-soft">보유 크레딧</p>
        <CreditBadge credits={state.credits} />
      </div>
      <p className="font-display text-[18px] text-ink">화면에 표시된 글자를 입력해주세요</p>
      <div
        className="mt-3 flex h-24 select-none items-center justify-center gap-1 rounded-2xl border-2 border-white bg-[repeating-linear-gradient(-45deg,#fff3d1_0_10px,#fbeccb_10px_20px)] shadow-[0_3px_0_#e8cf98]"
        aria-label={`표시된 글자: ${EARN_PHRASE}`}
      >
        {EARN_PHRASE.split("").map((ch, i) => (
          <span
            key={i}
            className="font-display text-[34px] text-rose-deep"
            style={{ transform: `rotate(${[-8, 6, -4, 9][i % 4]}deg) translateY(${[2, -3, 3, -2][i % 4]}px)` }}
          >
            {ch}
          </span>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="mt-4 flex gap-2"
      >
        <input
          key={shakeKey}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setResult(null);
          }}
          placeholder="여기에 입력"
          className={cx(
            "h-12 min-w-0 flex-1 rounded-2xl border-2 bg-white px-4 text-[16px] outline-none",
            result === "wrong" ? "animate-shake border-coral" : "border-white focus:border-rose-brand",
          )}
        />
        <div className="w-24 shrink-0">
          <PrimaryButton type="submit" className="h-12 text-[16px]" disabled={!text.trim()}>
            제출
          </PrimaryButton>
        </div>
      </form>
      <p className={cx("mt-2 h-5 text-[13px]", result === "ok" ? "text-[#0a9a6a]" : "text-coral")}>
        {result === "ok" && `${EARN_REWARD}크레딧을 받았어요! 또 입력하면 계속 모을 수 있어요.`}
        {result === "wrong" && "글자가 달라요. 다시 입력해 주세요."}
      </p>
    </div>
  );
}

/** 크레딧 사용 모션: 가운데에서 동전이 돌며 나타나 오른쪽 위 크레딧 표시로 날아간다 */
export function CoinFly({ targetId, amount, onDone }: { targetId: string; amount: number; onDone: () => void }) {
  const [vec, setVec] = useState<{ tx: number; ty: number } | null>(null);
  useEffect(() => {
    const el = document.getElementById(targetId);
    const r = el?.getBoundingClientRect();
    const cx0 = window.innerWidth / 2;
    const cy0 = window.innerHeight * 0.45;
    // 화면 크기를 읽어 한 번만 위치를 정한다
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVec(r ? { tx: r.left + r.width / 2 - cx0, ty: r.top + r.height / 2 - cy0 } : { tx: 120, ty: -300 });
    const t = setTimeout(onDone, 1300);
    return () => clearTimeout(t);
  }, [targetId, onDone]);
  if (!vec) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[60]">
      <div className="absolute inset-0 animate-[fade-up_0.2s_ease-out_both] bg-[#0a3550]/15" />
      <div
        className="animate-coin-fly absolute left-1/2 top-[45%] flex flex-col items-center [perspective:400px]"
        style={{ ["--tx" as string]: `${vec.tx}px`, ["--ty" as string]: `${vec.ty}px` }}
      >
        <CreditIcon size={84} className="drop-shadow-[0_6px_10px_rgba(160,110,0,0.4)]" />
      </div>
      <div className="absolute inset-x-0 top-[56%] text-center">
        <p className="animate-float-up font-display inline-block text-[30px] text-coral [text-shadow:0_2px_0_#fff]">-{amount}</p>
      </div>
    </div>
  );
}
