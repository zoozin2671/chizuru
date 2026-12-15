"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** 휴대폰 화면 폭에 맞춘 바탕. 컴퓨터에서 열어도 가운데 폰 크기로 보인다. */
export function Page({
  children,
  className,
  bg = "bg-cream",
}: {
  children: ReactNode;
  className?: string;
  bg?: string;
}) {
  return (
    <div
      className={cx(
        "mx-auto flex min-h-dvh w-full max-w-[430px] flex-col shadow-[0_0_40px_rgba(120,60,90,0.08)]",
        bg,
        className,
      )}
    >
      {children}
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
    <header className="pt-safe sticky top-0 z-20 bg-cream/90 backdrop-blur">
      <div className="flex h-12 items-center px-2">
        <div className="w-12">
          {onBack && (
            <button
              aria-label="뒤로"
              onClick={onBack}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink active:bg-rose-soft"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
        <h1 className="flex-1 text-center text-[16px] font-semibold">{title}</h1>
        <div className="flex w-12 justify-end">{right}</div>
      </div>
      {step && (
        <div className="mx-5 mb-2 h-1 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-rose-brand transition-all"
            style={{ width: `${(step.now / step.total) * 100}%` }}
          />
        </div>
      )}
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
        "h-[52px] w-full rounded-2xl text-[16px] font-semibold transition active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100",
        variant === "primary" && "bg-rose-brand text-white shadow-[0_6px_16px_rgba(255,92,138,0.35)]",
        variant === "ghost" && "bg-transparent text-ink-soft",
        variant === "outline" && "border border-rose-brand/40 bg-white text-rose-deep",
        variant === "danger" && "bg-[#f04452] text-white",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="pb-safe sticky bottom-0 z-20 mt-auto bg-cream px-5 pt-3 shadow-[0_-10px_14px_-4px_#fff8f5]">
      {children}
    </div>
  );
}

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
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "h-9 rounded-full border px-3.5 text-[14px] transition active:scale-95",
        active && muted
          ? "border-rose-brand/40 bg-rose-soft text-rose-deep"
          : active
            ? "border-rose-brand bg-rose-brand text-white"
          : muted
            ? "border-dashed border-ink-soft/30 bg-white text-ink-soft"
            : "border-line bg-white text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-3">
      <h2 className="text-[15px] font-semibold text-ink">{children}</h2>
      {sub && <p className="mt-0.5 text-[13px] text-ink-soft">{sub}</p>}
    </div>
  );
}

export function MockBadge({ children = "시안" }: { children?: ReactNode }) {
  return (
    <span className="inline-block shrink-0 whitespace-nowrap rounded-md bg-ink/5 px-1.5 py-0.5 text-[11px] font-medium leading-tight text-ink-soft">
      {children}
    </span>
  );
}
