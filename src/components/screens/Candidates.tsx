"use client";

import { useEffect, useMemo, useState } from "react";
import { makeCandidates } from "@/lib/mock";
import { useStore } from "@/lib/store";
import { Portrait } from "../Avatar";
import { BottomBar, cx, MockBadge, Page, PrimaryButton, TopBar } from "../ui";
import { Sheet } from "./Intro";

/** 6) 후보 4명 중 고르기 또는 다시 만들기 */
export function Candidates() {
  const { state, update, go } = useStore();
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [retryOpen, setRetryOpen] = useState(false);
  const [request, setRequest] = useState("");
  const [lastRequest, setLastRequest] = useState("");

  const list = useMemo(
    () => makeCandidates(state.gender ?? "female", state.candidateRound, state.appearance.hairColor),
    [state.gender, state.candidateRound, state.appearance.hairColor],
  );

  // 실제로는 이미지 생성에 수십 초가 걸린다. 시안에서는 1.6초만 기다린다.
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 1600);
    return () => clearTimeout(t);
  }, [state.candidateRound]);

  const regenerate = () => {
    setRetryOpen(false);
    setLastRequest(request.trim());
    setRequest("");
    setSelected(null);
    setLoading(true);
    update((s) => ({ candidateRound: s.candidateRound + 1 }));
  };

  const choose = () => {
    const c = list.find((x) => x.id === selected);
    if (!c) return;
    update({ partner: c, personality: null });
    go("personality");
  };

  return (
    <Page>
      <TopBar onBack={() => go("appearance")} step={{ now: 4, total: 5 }} />
      <div className="flex-1 px-5 pt-2">
        <h1 className="text-[22px] font-bold leading-snug">
          {loading ? "후보를 만들고 있어요" : "마음에 드는 사람을 골라 주세요"}
        </h1>
        <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-soft">
          <MockBadge /> 그림은 자리 표시예요. 2단계에서 AI 이미지로 바뀌어요.
        </p>
        {lastRequest && !loading && (
          <p className="mt-2 rounded-xl bg-rose-soft px-3 py-2 text-[13px] text-rose-deep">
            요청 반영: &quot;{lastRequest}&quot;
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 pb-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse rounded-3xl bg-gradient-to-b from-rose-soft to-white" />
              ))
            : list.map((c, i) => (
                <button
                  key={c.id}
                  onClick={() => setSelected(c.id)}
                  style={{ animationDelay: `${i * 60}ms` }}
                  className={cx(
                    "animate-fade-up overflow-hidden rounded-3xl border-2 bg-white text-left transition active:scale-[0.97]",
                    selected === c.id ? "border-rose-brand shadow-[0_8px_24px_rgba(255,92,138,0.25)]" : "border-transparent",
                  )}
                >
                  <div className="relative aspect-square">
                    <Portrait c={c} size="fill" rounded="rounded-none" />
                    {selected === c.id && (
                      <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-rose-brand text-[14px] text-white">
                        ✓
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-[15px] font-bold">
                      {c.name} <span className="text-[13px] font-normal text-ink-soft">{c.age}세</span>
                    </p>
                    <p className="text-[12px] text-ink-soft">{c.job}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {c.tags.map((t) => (
                        <span key={t} className="rounded-md bg-rose-soft/70 px-1.5 py-0.5 text-[11px] text-rose-deep">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              ))}
        </div>
      </div>
      <BottomBar>
        <div className="grid grid-cols-[2fr_3fr] gap-2">
          <PrimaryButton variant="outline" disabled={loading} onClick={() => setRetryOpen(true)}>
            다시 만들기
          </PrimaryButton>
          <PrimaryButton disabled={!selected || loading} onClick={choose}>
            이 사람으로 할래요
          </PrimaryButton>
        </div>
      </BottomBar>

      {retryOpen && (
        <Sheet title="다시 만들기" onClose={() => setRetryOpen(false)}>
          <p className="text-[14px] text-ink-soft">바라는 점을 한 줄로 적으면 반영해요. 비워 둬도 돼요.</p>
          <input
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            placeholder={selected ? "예: 이 후보에서 눈만 더 크게" : "예: 좀 더 차분한 분위기로"}
            className="mt-3 h-12 w-full rounded-2xl border border-line bg-white px-4 text-[16px] outline-none focus:border-rose-brand"
          />
          <PrimaryButton className="mt-4" onClick={regenerate}>
            새 후보 4명 만들기
          </PrimaryButton>
        </Sheet>
      )}
    </Page>
  );
}
