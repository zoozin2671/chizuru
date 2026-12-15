export type Screen =
  | "splash"
  | "login"
  | "age"
  | "underage"
  | "gender"
  | "appearance"
  | "candidates"
  | "personality"
  | "notice"
  | "chatList"
  | "chatRoom"
  | "settings"
  | "memories";

export type PartnerGender = "female" | "male";

export interface AnimeCharacter {
  id: number;
  name: string;
  nameNative: string;
  series: string;
  hair: string; // 썸네일 색 (시안용)
}

export type AppearanceOptions = Record<string, string[]>;

export interface Candidate {
  id: string;
  name: string;
  age: number;
  job: string;
  summary: string;
  tags: string[];
  hair: string;
  skin: string;
  bg: [string, string];
}

export interface Personality {
  mainTrait: string;
  subTrait: string;
  sliders: Record<string, number>;
  speech: "반말" | "존댓말";
  nickname: string;
  job: string;
  lifestyle: string;
  city: string;
  hobbies: string[];
  name: string;
  age: number;
  birthday: string;
}

export interface ChatMessage {
  id: string;
  from: "me" | "partner" | "system";
  kind: "text" | "photo" | "date";
  text: string;
  time: number; // epoch ms
  read?: boolean;
}

export type Relationship = "dating" | "breakup";

export interface AppState {
  screen: Screen;
  deviceId: string;
  ageConfirmed: boolean;
  gender: PartnerGender | null;
  anime: AnimeCharacter[];
  appearance: AppearanceOptions;
  candidateRound: number;
  partner: Candidate | null;
  personality: Personality | null;
  noticeAccepted: boolean;
  messages: ChatMessage[];
  notifyAsked: boolean;
  relationship: Relationship;
  breakupStep: number; // 이별 후 시안 흐름 진행도
  pleadCount: number; // 붙잡기 횟수
  memories: { id: string; text: string; tag: string }[];
}
