"use client";

import { useState } from "react";
import { CITIES, HOBBIES, LIFESTYLES, MAIN_TRAITS, SLIDERS } from "@/lib/mock";
import { useStore } from "@/lib/store";
import type { Personality as P } from "@/lib/types";
import { Portrait } from "../Avatar";
import { BottomBar, Chip, cx, Page, PrimaryButton, SectionTitle, TopBar } from "../ui";

const RECOMMENDED_NAMES = {
  female: ["서윤", "하린", "지아", "유나", "소율"],
  male: ["도윤", "시우", "태오", "윤호", "재민"],
};

/** 7) 성격 세부 설정: 3쪽으로 나눔 */
export function Personality() {
  const { state, update, go } = useStore();
  const partner = state.partner;
  const [page, setPage] = useState(0);
  const [p, setP] = useState<P>(
    () =>
      state.personality ?? {
        mainTrait: "다정",
        subTrait: "",
        sliders: Object.fromEntries(SLIDERS.map((s) => [s.key, 50])),
        speech: "반말",
        nickname: "",
        job: partner?.job ?? "",
        lifestyle: "보통",
        city: CITIES[0],
        hobbies: [],
        name: partner?.name ?? "",
        age: partner?.age ?? 25,
        birthday: "",
      },
  );
  const set = (patch: Partial<P>) => setP((cur) => ({ ...cur, ...patch }));
  const pages = ["성격과 말투", "연락과 감정", "생활과 프로필"];

  const next = () => {
    if (page < 2) {
      setPage(page + 1);
      window.scrollTo(0, 0);
      return;
    }
    update({ personality: p });
    go("notice");
  };

  const canFinish = p.name.trim().length > 0 && p.age >= 20;

  return (
    <Page>
      <TopBar
        title={pages[page]}
        onBack={() => (page === 0 ? go("candidates") : setPage(page - 1))}
        step={{ now: 5, total: 5 }}
      />
      <div className="flex-1 px-5 pt-2 pb-6">
        {partner && page === 0 && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl bg-white p-3">
            <Portrait c={partner} size={52} />
            <div>
              <p className="text-[15px] font-semibold">{p.name || partner.name}의 성격을 정해요</p>
              <p className="text-[12px] text-ink-soft">
                {pages[page]} · {page + 1}/3
              </p>
            </div>
          </div>
        )}
        {page > 0 && <p className="mb-5 text-[12px] text-ink-soft">{page + 1}/3</p>}

        {page === 0 && (
          <div className="flex flex-col gap-7">
            <section>
              <SectionTitle sub="처음 고른 게 주 성격, 다음 고른 게 보조 성격이에요. 다시 누르면 빠져요">기본 성격</SectionTitle>
              <div className="flex flex-wrap gap-2">
                {MAIN_TRAITS.map((t) => {
                  const isMain = p.mainTrait === t;
                  const isSub = p.subTrait === t;
                  return (
                    <button
                      key={t}
                      onClick={() => {
                        if (isMain) set({ mainTrait: p.subTrait, subTrait: "" });
                        else if (isSub) set({ subTrait: "" });
                        else if (!p.mainTrait) set({ mainTrait: t });
                        else set({ subTrait: t });
                      }}
                      className={cx(
                        "relative h-10 rounded-full border px-4 text-[14px] transition active:scale-95",
                        isMain && "border-rose-brand bg-rose-brand text-white",
                        isSub && "border-rose-brand bg-rose-soft text-rose-deep",
                        !isMain && !isSub && "border-line bg-white",
                      )}
                    >
                      {t}
                      {(isMain || isSub) && (
                        <span className="ml-1 text-[10px] opacity-80">{isMain ? "주" : "보조"}</span>
                      )}
                    </button>
                  );
                })}
              </div>
              <button
                className="mt-2 text-[12px] text-ink-soft underline"
                onClick={() => set({ mainTrait: p.subTrait || p.mainTrait, subTrait: p.subTrait ? p.mainTrait : "" })}
              >
                주·보조 바꾸기
              </button>
            </section>

            <section>
              <SectionTitle>말투</SectionTitle>
              <div className="flex gap-2">
                {(["반말", "존댓말"] as const).map((s) => (
                  <Chip key={s} active={p.speech === s} onClick={() => set({ speech: s })}>
                    {s}
                  </Chip>
                ))}
              </div>
              <input
                value={p.nickname}
                onChange={(e) => set({ nickname: e.target.value })}
                placeholder="나를 부르는 애칭 (예: 자기, 애기) · 비워도 돼요"
                className="mt-3 h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[16px] outline-none focus:border-rose-brand"
              />
              <div className="mt-4 flex flex-col gap-4">
                {SLIDERS.filter((s) => s.group === "말투").map((s) => (
                  <Slider key={s.key} def={s} value={p.sliders[s.key] ?? 50} onChange={(v) => set({ sliders: { ...p.sliders, [s.key]: v } })} />
                ))}
              </div>
            </section>
          </div>
        )}

        {page === 1 && (
          <div className="flex flex-col gap-7">
            {["연락 스타일", "감정 표현", "대화 성향"].map((g) => (
              <section key={g}>
                <SectionTitle>{g}</SectionTitle>
                <div className="flex flex-col gap-4 rounded-2xl bg-white p-4">
                  {SLIDERS.filter((s) => s.group === g).map((s) => (
                    <Slider key={s.key} def={s} value={p.sliders[s.key] ?? 50} onChange={(v) => set({ sliders: { ...p.sliders, [s.key]: v } })} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {page === 2 && (
          <div className="flex flex-col gap-7">
            <section>
              <SectionTitle>이름 · 나이 · 생일</SectionTitle>
              <div className="flex gap-2">
                <input
                  value={p.name}
                  onChange={(e) => set({ name: e.target.value })}
                  placeholder="이름"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3.5 text-[16px] outline-none focus:border-rose-brand"
                />
                <button
                  onClick={() => {
                    const list = RECOMMENDED_NAMES[state.gender ?? "female"];
                    const i = (list.indexOf(p.name) + 1) % list.length;
                    set({ name: list[i] });
                  }}
                  className="h-11 shrink-0 rounded-xl bg-rose-soft px-3 text-[13px] font-medium text-rose-deep"
                >
                  추천받기
                </button>
              </div>
              <div className="mt-2 flex gap-2">
                <label className="flex h-11 flex-1 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[15px]">
                  <span className="text-ink-soft">나이</span>
                  <select
                    value={p.age}
                    onChange={(e) => set({ age: Number(e.target.value) })}
                    className="flex-1 bg-transparent text-[16px] outline-none"
                  >
                    {Array.from({ length: 20 }, (_, i) => 20 + i).map((a) => (
                      <option key={a} value={a}>
                        {a}세
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex h-11 flex-1 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[15px]">
                  <span className="shrink-0 text-ink-soft">생일</span>
                  <input
                    type="date"
                    value={p.birthday}
                    onChange={(e) => set({ birthday: e.target.value })}
                    className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
                  />
                </label>
              </div>
              <p className="mt-1.5 text-[12px] text-ink-soft">연인은 모두 성인이라 20세부터 고를 수 있어요.</p>
            </section>

            <section>
              <SectionTitle>직업 · 전공</SectionTitle>
              <input
                value={p.job}
                onChange={(e) => set({ job: e.target.value })}
                placeholder="예: 출판사 편집자, 대학원생(심리학)"
                className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[16px] outline-none focus:border-rose-brand"
              />
            </section>

            <section>
              <SectionTitle>생활 패턴</SectionTitle>
              <div className="flex gap-2">
                {LIFESTYLES.map((l) => (
                  <Chip key={l} active={p.lifestyle === l} onClick={() => set({ lifestyle: l })}>
                    {l}
                  </Chip>
                ))}
              </div>
            </section>

            <section>
              <SectionTitle sub="실제 지명 대신 가상의 도시를 써요">사는 곳</SectionTitle>
              <div className="flex flex-wrap gap-2">
                {CITIES.map((c) => (
                  <Chip key={c} active={p.city === c} onClick={() => set({ city: c })}>
                    {c}
                  </Chip>
                ))}
              </div>
            </section>

            <section>
              <SectionTitle sub="여러 개 고를 수 있어요">취미 · 관심사</SectionTitle>
              <div className="flex flex-wrap gap-2">
                {HOBBIES.map((h) => (
                  <Chip
                    key={h}
                    active={p.hobbies.includes(h)}
                    onClick={() =>
                      set({ hobbies: p.hobbies.includes(h) ? p.hobbies.filter((x) => x !== h) : [...p.hobbies, h] })
                    }
                  >
                    {h}
                  </Chip>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
      <BottomBar>
        <PrimaryButton onClick={next} disabled={page === 2 && !canFinish}>
          {page < 2 ? "다음" : "완성하기"}
        </PrimaryButton>
      </BottomBar>
    </Page>
  );
}

function Slider({
  def,
  value,
  onChange,
}: {
  def: (typeof SLIDERS)[number];
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-[14px] font-medium">{def.label}</p>
      <input
        type="range"
        min={0}
        max={100}
        step={25}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        aria-label={def.label}
      />
      <div className="flex justify-between text-[11px] text-ink-soft">
        <span>{def.left}</span>
        <span>{def.right}</span>
      </div>
    </div>
  );
}
