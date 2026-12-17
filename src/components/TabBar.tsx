"use client";

import { useStore } from "@/lib/store";
import { cx } from "./ui";

export function TabBar({ active }: { active: "chat" | "settings" }) {
  const { go, state } = useStore();
  const unread = state.messages.filter((m) => m.from === "partner" && !m.read).length;
  const tabs = [
    {
      key: "chat" as const,
      label: "채팅",
      screen: "chatList" as const,
      icon: (
        <path
          d="M12 4C7 4 3 7.1 3 11c0 2.4 1.5 4.5 3.8 5.8L6 20l3.8-2.2c.7.1 1.4.2 2.2.2 5 0 9-3.1 9-7s-4-7-9-7z"
          fill="currentColor"
        />
      ),
    },
    {
      key: "settings" as const,
      label: "설정",
      screen: "settings" as const,
      icon: (
        <>
          <circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="2" />
          <path
            d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2L5.5 5.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      ),
    },
  ];
  return (
    <nav className="pb-safe sticky bottom-0 z-20 mt-auto flex rounded-t-3xl border-t-2 border-white bg-[#fffaf0]/95 shadow-[0_-4px_16px_-8px_rgba(10,119,166,0.35)] backdrop-blur">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => go(t.screen)}
          className={cx(
            "relative flex flex-1 flex-col items-center gap-0.5 pt-2 text-[11px]",
            active === t.key ? "text-rose-brand" : "text-ink-soft/60",
          )}
        >
          <svg width="26" height="26" viewBox="0 0 24 24">
            {t.icon}
          </svg>
          {t.label}
          {t.key === "chat" && unread > 0 && (
            <span className="absolute left-1/2 top-1 ml-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-coral px-1 text-[10px] font-bold text-white">
              {unread}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}
