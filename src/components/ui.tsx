"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** 떠다니는 구름 두 조각 (아주 천천히 움직임) */
function Clouds() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 overflow-hidden">
      <svg className="animate-drift absolute -left-6 top-10 w-32 opacity-80" viewBox="0 0 120 50">
        <path d="M20 40 Q8 40 10 30 Q12 20 26 22 Q30 8 48 12 Q60 2 74 14 Q92 10 94 26 Q110 26 108 38 Q106 44 96 42 Z" fill="#fff" />
      </svg>
      <svg className="animate-drift absolute -right-4 top-2 w-24 opacity-70 [animation-delay:-6s]" viewBox="0 0 120 50">
        <path d="M20 40 Q8 40 10 30 Q12 20 26 22 Q30 8 48 12 Q60 2 74 14 Q92 10 94 26 Q110 26 108 38 Q106 44 96 42 Z" fill="#fff" />
      </svg>
    </div>
  );
}

/** 휴대폰 화면 폭에 맞춘 바탕. 기본은 하늘→모래사장 배경. */
export function Page({
  children,
  className,
  bg = "bg-beach",
  clouds = true,
}: {
  children: ReactNode;
  className?: string;
  bg?: string;
  clouds?: boolean;
}) {
  return (
    <div
      className={cx(
        "relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col shadow-[0_0_40px_rgba(10,90,130,0.12)]",
        bg,
        className,
      )}
    >
      {clouds && <Clouds />}
      {children}
    </div>
  );
}

/** 진행 막대: 물결이 차오르고 끝에 작은 돛단배 */
function WaveProgress({ now, total }: { now: number; total: number }) {
  const pct = (now / total) * 100;
  return (
    <div className="relative mx-5 mb-2 mt-1 h-3">
      <div className="absolute inset-0 overflow-hidden rounded-full bg-white/80 shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#7fe0ea] to-rose-brand transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <svg
        aria-hidden
        className="absolute -top-[15px] h-6 w-6 -translate-x-1/2 transition-all duration-500"
        style={{ left: `${pct}%` }}
        viewBox="0 0 24 24"
      >
        <path d="M12 2 L12 15 L4 15 Z" fill="#fff" stroke="#0a77a6" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M13 5 L19 15 L13 15 Z" fill="#ff6f61" />
        <path d="M3 16 H21 L18 20 H6 Z" fill="#0a77a6" />
      </svg>
    </div>
  );
}

export function TopBar({
  title,
  onBack,
  right,
  step,
}: {
  title?: string;
  onBack?: () => void;
  right?: ReactNode;
  step?: { now: number; total: number };
}) {
  return (
    <header className="pt-safe sticky top-0 z-20 bg-[#d4f0fd]/80 backdrop-blur-md">
      <div className="flex h-12 items-center px-2">
        <div className="w-16">
          {onBack && (
            <button
              aria-label="뒤로"
              onClick={onBack}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink active:bg-white/60"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
        <h1 className="flex-1 text-center text-[18px] text-ink">{title}</h1>
        <div className="flex min-w-16 justify-end pr-1">{right}</div>
      </div>
      {step && <WaveProgress now={step.now} total={step.total} />}
    </header>
  );
}

export function PrimaryButton({
  children,
  className,
  variant = "primary",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" | "danger" }) {
  return (
    <button
      {...rest}
      className={cx(
        "h-[52px] w-full rounded-[18px] text-[17px] transition disabled:opacity-45",
        variant !== "ghost" && "font-display",
        variant === "primary" && "btn-sea border-2 border-white text-white",
        variant === "ghost" && "bg-transparent text-[15px] text-ink-soft",
        variant === "outline" &&
          "border-2 border-white bg-[#fff7e3] text-rose-deep shadow-[0_4px_0_#e8cf98] active:translate-y-[3px] active:shadow-[0_1px_0_#e8cf98]",
        variant === "danger" && "border-2 border-white bg-coral text-white shadow-[0_4px_0_#d24f43] active:translate-y-[3px]",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="pb-safe sticky bottom-0 z-20 mt-auto bg-gradient-to-t from-[#fbeccb] via-[#fbeccb]/95 to-[#fbeccb]/0 px-5 pt-6">
      {children}
    </div>
  );
}

// 조약돌 모양 몇 가지. 글자에 따라 모양이 정해져 늘 같은 돌로 보인다.
const PEBBLE_SHAPES = [
  "58% 42% 55% 45% / 55% 60% 40% 45%",
  "45% 55% 40% 60% / 60% 45% 55% 40%",
  "62% 38% 50% 50% / 48% 52% 48% 52%",
  "50% 50% 62% 38% / 42% 58% 42% 58%",
  "40% 60% 52% 48% / 58% 40% 60% 42%",
];
function shapeFor(key: string) {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PEBBLE_SHAPES[h % PEBBLE_SHAPES.length];
}

/** 선택지: 바닷가 조약돌 */
export function Chip({
  active,
  children,
  onClick,
  muted,
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  muted?: boolean;
}) {
  const label = typeof children === "string" ? children : String(children);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={{ borderRadius: shapeFor(label) }}
      className={cx(
        "pebble font-display relative min-h-10 px-4 py-2 text-[15px] text-ink transition active:scale-95",
        muted && "pebble-sand",
        active && (muted ? "pebble-sand-on" : "pebble-on"),
      )}
    >
      {children}
    </button>
  );
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-3">
      <h2 className="text-[17px] text-ink">{children}</h2>
      {sub && <p className="mt-0.5 text-[13px] text-ink-soft">{sub}</p>}
    </div>
  );
}

export function MockBadge({ children = "시안" }: { children?: ReactNode }) {
  return (
    <span className="inline-block shrink-0 whitespace-nowrap rounded-md bg-white/70 px-1.5 py-0.5 text-[11px] font-medium leading-tight text-ink-soft">
      {children}
    </span>
  );
}

/** 크레딧 아이콘: 금빛 조개 동전 */
export function CreditIcon({ size = 20, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="16" cy="16" r="15" fill="#ffd23f" stroke="#e0a400" strokeWidth="2" />
      <circle cx="16" cy="16" r="11" fill="#ffe27a" />
      <path
        d="M16 8 C11 8 8.5 12 9 17 L16 24 L23 17 C23.5 12 21 8 16 8 Z"
        fill="#fff6cf"
        stroke="#d99a00"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M16 9 V23 M12.3 10.5 L14 22 M19.7 10.5 L18 22" stroke="#d99a00" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

/** 숫자가 부드럽게 바뀌는 크레딧 표시. 바뀔 때 +5 / -20 이 떠오른다. */
export function CreditBadge({ credits, id }: { credits: number; id?: string }) {
  const [shown, setShown] = useState(credits);
  const [delta, setDelta] = useState<{ v: number; k: number } | null>(null);
  const prev = useRef(credits);

  useEffect(() => {
    const from = prev.current;
    const to = credits;
    prev.current = to;
    if (from === to) return;
    // 동전이 날아와 닿을 즈음 숫자가 바뀌도록 살짝 늦춘다
    const startDelay = to < from ? 900 : 150;
    let raf = 0;
    const t = setTimeout(() => {
      setDelta({ v: to - from, k: Date.now() });
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / 600);
        setShown(Math.round(from + (to - from) * p));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, startDelay);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, [credits]);

  return (
    <div id={id} className="relative">
      <div
        key={delta?.k}
        className={cx(
          "flex h-8 items-center gap-1 rounded-full border-2 border-white bg-[#fff6d6] pl-1 pr-2.5 text-[14px] font-bold text-[#9a6b00] shadow-[0_2px_0_#e8cf98]",
          delta && "animate-pop",
        )}
      >
        <CreditIcon size={22} />
        {shown}
      </div>
      {delta && (
        <span
          key={`d${delta.k}`}
          className={cx(
            "animate-float-up pointer-events-none absolute -bottom-6 right-1 text-[14px] font-bold",
            delta.v > 0 ? "text-[#0a9a6a]" : "text-coral",
          )}
        >
          {delta.v > 0 ? `+${delta.v}` : delta.v}
        </span>
      )}
    </div>
  );
}
