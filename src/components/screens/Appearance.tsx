"use client";

import { useEffect, useState } from "react";
import { searchCharacters } from "@/lib/anilist";
import { APPEARANCE_CATEGORIES, NO_PREF } from "@/lib/mock";
import { useStore } from "@/lib/store";
import type { AnimeCharacter, AppearanceOptions } from "@/lib/types";
import { BottomBar, Chip, MockBadge, Page, PrimaryButton, SectionTitle, TopBar } from "../ui";

function AnimeThumb({ c, size = 52 }: { c: AnimeCharacter; size?: number }) {
  if (c.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={c.image}
        alt=""
        loading="lazy"
        className="shrink-0 rounded-xl bg-white object-cover"
        style={{ width: size, height: size * 1.3 }}
      />
    );
  }
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-xl text-[15px] font-bold text-white"
      style={{
        width: size,
        height: size * 1.3,
        background: `linear-gradient(160deg, ${c.hair}, #f5c9d6)`,
      }}
      aria-hidden
    >
      {c.name.slice(-2, -1)}
    </div>
  );
}

/** 5) 외형 설문: (1) 좋아하는 애니 캐릭터 고르기 → (2) 세부 외형 옵션 */
export function Appearance() {
  const { state, update, go } = useStore();
  const [step, setStep] = useState<1 | 2>(1);
  const [picked, setPicked] = useState<AnimeCharacter[]>(state.anime);
  const [opts, setOpts] = useState<AppearanceOptions>(state.appearance);

  const next = () => {
    if (step === 1) {
      update({ anime: picked });
      setStep(2);
      window.scrollTo(0, 0);
    } else {
      update({ appearance: opts, candidateRound: 0, candidates: [] });
      go("candidates");
    }
  };

  return (
    <Page>
      <TopBar
        onBack={() => (step === 1 ? go("gender") : setStep(1))}
        step={{ now: step === 1 ? 2 : 3, total: 5 }}
      />
      {step === 1 ? <AnimeSearch picked={picked} setPicked={setPicked} /> : <OptionsForm opts={opts} setOpts={setOpts} />}
      <BottomBar>
        <PrimaryButton onClick={next}>
          {step === 1 ? (picked.length ? `${picked.length}명 고르고 다음` : "건너뛰고 다음") : "후보 만들기"}
        </PrimaryButton>
      </BottomBar>
    </Page>
  );
}

function AnimeSearch({
  picked,
  setPicked,
}: {
  picked: AnimeCharacter[];
  setPicked: (v: AnimeCharacter[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AnimeCharacter[]>([]);
  const [loading, setLoading] = useState(false);

  const [source, setSource] = useState<"anilist" | "preview">("anilist");

  // 입력을 멈추고 0.5초 뒤에 검색 (AniList 요청 한도 대비)
  useEffect(() => {
    if (!query.trim()) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      searchCharacters(query, ctrl.signal)
        .then((r) => {
          setResults(r.items);
          setSource(r.source);
          setLoading(false);
        })
        .catch(() => {
          /* 새 검색어로 바뀌어 취소됨 */
        });
    }, 500);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query]);

  const toggle = (c: AnimeCharacter) =>
    setPicked(picked.some((p) => p.id === c.id) ? picked.filter((p) => p.id !== c.id) : [...picked, c]);

  return (
    <div className="relative flex-1 px-5 pt-2">
      <h1 className="text-[26px] leading-snug">좋아하는 애니 캐릭터를 골라 주세요</h1>
      <p className="mt-1.5 text-[14px] text-ink-soft">
        여러 명 골라도 돼요. 고른 캐릭터들의 머리색·눈매·분위기를 참고해요.
      </p>

      <div className="relative mt-5">
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" width="18" height="18" viewBox="0 0 24 24" fill="none">
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
          <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLoading(Boolean(e.target.value.trim()));
            if (!e.target.value.trim()) setResults([]);
          }}
          placeholder="캐릭터 이름 (영어·일본어가 잘 찾아져요)"
          className="h-12 w-full rounded-2xl border-2 border-white bg-white/95 pl-10 pr-4 text-[16px] shadow-[0_3px_0_#cfe9f3] outline-none focus:border-rose-brand"
        />
      </div>
      {source === "preview" ? (
        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-soft">
          <MockBadge /> 검색 서버에 연결되지 않아 예시 결과가 나와요.
        </p>
      ) : (
        <p className="mt-2 text-[12px] text-ink-soft">AniList에서 찾아요. 한글 이름은 잘 안 찾아질 수 있어요.</p>
      )}

      {picked.length > 0 && (
        <div className="mt-5">
          <SectionTitle>고른 캐릭터 {picked.length}</SectionTitle>
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
            {picked.map((c) => (
              <div key={c.id} className="relative w-[60px] shrink-0">
                <AnimeThumb c={c} size={60} />
                <button
                  aria-label={`${c.name} 빼기`}
                  onClick={() => toggle(c)}
                  className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[12px] text-white"
                >
                  ✕
                </button>
                <p className="mt-1 truncate text-center text-[11px]">{c.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 pb-4">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-8 text-[14px] text-ink-soft">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-rose-brand border-t-transparent" />
            찾는 중…
          </div>
        )}
        {!loading && query.trim() && (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border-2 border-white bg-white/95 shadow-[0_3px_0_#e8cf98]">
            {results.length === 0 && (
              <li className="px-4 py-6 text-center text-[13px] text-ink-soft">찾는 캐릭터가 없어요. 영어나 일본어 이름으로 찾아 보세요.</li>
            )}
            {results.map((c) => {
              const on = picked.some((p) => p.id === c.id);
              return (
                <li key={c.id}>
                  <button onClick={() => toggle(c)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-rose-soft/60">
                    <AnimeThumb c={c} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium">{c.name}</p>
                      <p className="truncate text-[12px] text-ink-soft">
                        {[c.nameNative, c.series].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-[12px] ${
                        on ? "border-rose-brand bg-rose-brand text-white" : "border-line"
                      }`}
                    >
                      {on && "✓"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {!query.trim() && picked.length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-white bg-white/40 px-4 py-8 text-center text-[13px] leading-relaxed text-ink-soft">
            예: &quot;Mikasa&quot;, &quot;ミカサ&quot;
            <br />
            원작 캐릭터가 학생이어도 외형 느낌만 가져오고,
            <br />
            만들어지는 연인은 항상 성인이에요.
          </div>
        )}
      </div>
    </div>
  );
}

function OptionsForm({
  opts,
  setOpts,
}: {
  opts: AppearanceOptions;
  setOpts: (v: AppearanceOptions) => void;
}) {
  // 모든 항목 여러 개 선택. "상관없음"을 누르면 고른 것이 모두 풀린다.
  const choose = (key: string, value: string) => {
    const cur = opts[key] ?? [];
    const nextVals =
      value === NO_PREF ? [] : cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
    setOpts({ ...opts, [key]: nextVals });
  };

  return (
    <div className="relative flex-1 px-5 pt-2">
      <h1 className="text-[26px] leading-snug">세부 외형을 골라 주세요</h1>
      <p className="mt-1.5 text-[14px] text-ink-soft">
        그림체는 2D 애니풍이에요. 항목마다 여러 개 고를 수 있고, 안 고르면 &quot;상관없음&quot;이에요.
      </p>
      <div className="mt-6 flex flex-col gap-6 pb-6">
        {APPEARANCE_CATEGORIES.map((cat) => {
          const cur = opts[cat.key] ?? [];
          return (
            <section key={cat.key}>
              <SectionTitle>{cat.label}</SectionTitle>
              <div className="flex flex-wrap gap-2">
                <Chip muted active={cur.length === 0} onClick={() => choose(cat.key, NO_PREF)}>
                  {NO_PREF}
                </Chip>
                {cat.options.map((o) => (
                  <Chip key={o} active={cur.includes(o)} onClick={() => choose(cat.key, o)}>
                    {o}
                  </Chip>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
