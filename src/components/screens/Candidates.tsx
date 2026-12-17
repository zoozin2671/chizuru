"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AccessError, fetchCandidates, fetchPortrait, type EngineMode } from "@/lib/engineClient";
import { REGEN_COST, useStore } from "@/lib/store";
import type { Candidate } from "@/lib/types";
import { Portrait } from "../Avatar";
import { CoinFly, EarnCredits } from "../Credits";
import { BottomBar, CreditBadge, CreditIcon, cx, MockBadge, Page, PrimaryButton, TopBar } from "../ui";
import { Sheet } from "./Intro";

const TILT = ["-rotate-[1.6deg]", "rotate-[1.2deg]", "rotate-[1.4deg]", "-rotate-[1deg]"];

interface GenOptions {
  request?: string;
  basedOn?: Candidate | null;
  paid?: boolean;
}

/** 6) 후보 4명 중 고르기 또는 크레딧을 써서 다시 만들기 */
export function Candidates() {
  const { state, update, go } = useStore();
  const list = state.candidates;
  const [loading, setLoading] = useState(list.length === 0);
  const [drawing, setDrawing] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<EngineMode>(list.some((c) => c.image) ? "live" : "mock");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "retry" | "earn" | "code">(null);
  const [request, setRequest] = useState("");
  const [lastRequest, setLastRequest] = useState("");
  const [flying, setFlying] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const pendingGen = useRef<GenOptions | null>(null);
  const started = useRef(false);

  const generate = useCallback(
    async (opts: GenOptions) => {
      setLoading(true);
      setError("");
      setSelected(null);
      const code = state.accessCode;
      try {
        const res = await fetchCandidates(
          {
            gender: state.gender ?? "female",
            anime: state.anime.map((a) => ({ name: a.name, series: a.series, description: a.description })),
            appearance: state.appearance,
            request: opts.request,
            basedOn: opts.basedOn?.visual ? { name: opts.basedOn.name, visual: opts.basedOn.visual } : null,
            avoidNames: state.shownNames,
          },
          code,
        );
        setMode(res.mode);
        update((s) => ({
          candidates: res.candidates,
          shownNames: [...s.shownNames, ...res.candidates.map((c) => c.name)].slice(-24),
          candidateRound: s.candidateRound + 1,
        }));
        setLoading(false);
        if (res.mode !== "live") return;

        // 그림 4장은 동시에 그리고, 다 된 것부터 보여 준다.
        setDrawing(new Set(res.candidates.map((c) => c.id)));
        const gender = state.gender ?? "female";
        await Promise.all(
          res.candidates.map(async (c) => {
            try {
              const image = await fetchPortrait(c, gender, code);
              if (image) {
                update((s) => ({ candidates: s.candidates.map((x) => (x.id === c.id ? { ...x, image } : x)) }));
              }
            } catch (e) {
              if (!(e instanceof AccessError)) setError("일부 그림을 만들지 못했어요. 그 후보는 자리 표시 그림으로 보여요.");
            } finally {
              setDrawing((d) => {
                const n = new Set(d);
                n.delete(c.id);
                return n;
              });
            }
          }),
        );
      } catch (e) {
        setLoading(false);
        if (opts.paid) update((s) => ({ credits: s.credits + REGEN_COST })); // 실패하면 크레딧 돌려주기
        if (e instanceof AccessError) {
          pendingGen.current = { ...opts, paid: false };
          setSheet("code");
          return;
        }
        setError((e as Error).message || "후보를 만들지 못했어요.");
      }
    },
    [state.accessCode, state.gender, state.anime, state.appearance, state.shownNames, update],
  );

  // 처음 들어왔는데 후보가 없으면 바로 만든다 (첫 생성은 무료)
  useEffect(() => {
    if (started.current || list.length > 0) return;
    started.current = true;
    void generate({});
  }, [list.length, generate]);

  const enough = state.credits >= REGEN_COST;
  const busy = loading || flying || drawing.size > 0;

  const confirmRegen = () => {
    if (!enough) return;
    setSheet(null);
    const req = request.trim();
    setLastRequest(req);
    setRequest("");
    pendingGen.current = { request: req, basedOn: list.find((x) => x.id === selected) ?? null, paid: true };
    setFlying(true);
    update((s) => ({ credits: s.credits - REGEN_COST }));
  };

  const afterCoin = useCallback(() => {
    setFlying(false);
    const opts = pendingGen.current ?? {};
    pendingGen.current = null;
    void generate(opts);
  }, [generate]);

  const saveCode = () => {
    const code = codeInput.trim();
    if (!code) return;
    update({ accessCode: code });
    setSheet(null);
    const opts = pendingGen.current ?? {};
    pendingGen.current = null;
    // 저장된 코드가 반영된 다음 렌더에서 다시 시도
    setTimeout(() => void generate(opts), 0);
  };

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
        {mode !== "live" && !loading && (
          <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-soft">
            <MockBadge>예시</MockBadge> AI 키가 연결되면 실제 그림과 설정이 나와요.
          </p>
        )}
        {drawing.size > 0 && (
          <p className="mt-1.5 text-[13px] text-ink-soft">그림을 그리고 있어요. 10~30초쯤 걸려요.</p>
        )}
        {error && (
          <div className="mt-2 rounded-xl bg-white/80 px-3 py-2 text-[13px] text-coral">
            {error}
            {list.length === 0 && (
              <button className="ml-2 underline" onClick={() => void generate({})}>
                다시 시도
              </button>
            )}
          </div>
        )}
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
                    {drawing.has(c.id) && (
                      <div className="absolute inset-0 flex items-center justify-center bg-white/50 backdrop-blur-[2px]">
                        <span className="h-6 w-6 animate-spin rounded-full border-2 border-rose-brand border-t-transparent" />
                      </div>
                    )}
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
          <PrimaryButton variant="outline" disabled={busy} onClick={() => setSheet("retry")}>
            다시 만들기
          </PrimaryButton>
          <PrimaryButton disabled={!selected || busy} onClick={choose}>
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

      {sheet === "code" && (
        <Sheet title="초대 코드를 입력해 주세요" onClose={() => setSheet(null)}>
          <p className="text-[14px] text-ink-soft">치즈루는 초대받은 사람만 쓸 수 있어요. 받은 코드를 한 번만 입력하면 돼요.</p>
          <input
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="초대 코드"
            autoCapitalize="off"
            className="mt-3 h-12 w-full rounded-2xl border-2 border-white bg-white px-4 text-[16px] shadow-[0_2px_0_#e8cf98] outline-none focus:border-rose-brand"
          />
          <PrimaryButton className="mt-4" disabled={!codeInput.trim()} onClick={saveCode}>
            확인
          </PrimaryButton>
        </Sheet>
      )}

      {flying && <CoinFly targetId="credit-badge" amount={REGEN_COST} onDone={afterCoin} />}
    </Page>
  );
}
