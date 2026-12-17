"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { AppState, Screen } from "./types";
import { MOCK_MEMORIES } from "./mock";

const STORAGE_KEY = "chizuru-prototype-v2";

/** 신규 사용자 시작 크레딧 (시안용 임시값) */
export const START_CREDITS = 40;
export const REGEN_COST = 20;
export const EARN_REWARD = 5;

function newDeviceId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const initialState = (): AppState => ({
  screen: "splash",
  deviceId: "",
  ageConfirmed: false,
  gender: null,
  anime: [],
  appearance: {},
  candidateRound: 0,
  partner: null,
  personality: null,
  noticeAccepted: false,
  messages: [],
  notifyAsked: false,
  relationship: "dating",
  breakupStep: 0,
  pleadCount: 0,
  userName: "",
  userAge: null,
  callName: "",
  ageStage: "none",
  nickname: "",
  nickAsked: false,
  userMsgCount: 0,
  greeted: false,
  credits: START_CREDITS,
  candidates: [],
  shownNames: [],
  accessCode: "",
  memories: MOCK_MEMORIES,
});

interface Store {
  state: AppState;
  hydrated: boolean;
  update: (patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)) => void;
  go: (screen: Screen) => void;
  reset: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [hydrated, setHydrated] = useState(false);

  // 기기마다 보이지 않는 사용자 ID를 만들고, 진행 상황을 기기에 저장한다.
  useEffect(() => {
    let saved: Partial<AppState> = {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch {
      /* 저장된 값이 깨졌으면 새로 시작 */
    }
    // localStorage는 브라우저에서만 읽을 수 있어 첫 화면을 그린 뒤 한 번 불러온다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({
      ...initialState(),
      ...saved,
      deviceId: saved.deviceId || newDeviceId(),
      screen: "splash",
    });
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* 저장 공간이 없으면 무시 */
    }
  }, [state, hydrated]);

  const update = useCallback<Store["update"]>((patch) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);

  const go = useCallback((screen: Screen) => {
    setState((s) => ({ ...s, screen }));
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  }, []);

  const reset = useCallback(() => {
    setState((s) => ({ ...initialState(), deviceId: s.deviceId, screen: "splash" }));
  }, []);

  return (
    <Ctx.Provider value={{ state, hydrated, update, go, reset }}>{children}</Ctx.Provider>
  );
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}

/** 이미 연인이 있으면 로고 다음 바로 채팅 목록으로 */
export function nextAfterSplash(s: AppState): Screen {
  if (s.partner && s.personality && s.noticeAccepted) return "chatList";
  return "login";
}
