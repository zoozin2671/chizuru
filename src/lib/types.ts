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
  | "chatIntro"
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
  job: string;
  lifestyle: string;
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
  userName: string; // 상대가 처음에 "OO님"으로 부를 내 이름
  userAge: number | null; // 첫 대화에서 알려준 내 나이
  callName: string; // 상대가 지금 나를 부르는 말 (처음 "OO님" → 나이 듣고 정함 → 애칭)
  ageStage: "none" | "smalltalk" | "asking" | "done"; // 첫 대화: 인사 → 가벼운 안부 → 나이 묻기 → 호칭 결정
  nickname: string; // 대화하며 정해진 애칭 (처음엔 비어 있음)
  nickAsked: boolean; // 상대가 애칭을 물어봤는지
  userMsgCount: number; // 내가 보낸 메시지 수
  greeted: boolean; // 첫 선톡을 받았는지
  credits: number;
  memories: { id: string; text: string; tag: string }[];
}
