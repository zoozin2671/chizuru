// 3단계 채팅: 연인 캐릭터의 답장을 AI로 만들 때 쓰는 규칙과 지시문.
// 서버(실제 AI 호출)와 화면(대화 흐름 지시문 만들기) 양쪽에서 쓴다.
import { SLIDERS } from "../mock";
import type { PartnerGender } from "../types";

export interface ChatPersona {
  name: string;
  gender: PartnerGender;
  age: number;
  job: string;
  summary: string;
  mainTrait: string;
  subTrait: string;
  sliders: Record<string, number>;
  /** 호칭을 정한 뒤 쓸 말투 (그 전에는 항상 존댓말) */
  speech: "반말" | "존댓말";
  lifestyle: string;
  hobbies: string[];
  birthday: string;
}

export interface ChatLine {
  from: "me" | "partner";
  text: string;
}

export interface ChatRequest {
  persona: ChatPersona;
  userName: string;
  userAge: number | null;
  /** 상대가 지금 나를 부르는 말 */
  callName: string;
  /** 지금 쓰는 말투 (나이를 듣기 전에는 존댓말) */
  speechNow: "반말" | "존댓말";
  relationship: "dating" | "breakup";
  /** 최근 대화 (오래된 것부터) */
  history: ChatLine[];
  /** 기억해 둔 사실 */
  memories: string[];
  /** 이번 답장에서 꼭 할 일 (첫 대화 흐름·이별 등). 없으면 평소 대화 */
  directive: string;
  /** 사용자 기기의 지금 시각 (예: "2026-12-17 (목) 23:40") */
  now: string;
}

export interface ChatReply {
  messages: string[];
  memory: string[];
}

export const HISTORY_LIMIT = 40;
export const MAX_BUBBLES = 6;

function sliderText(sliders: Record<string, number>): string {
  const out: string[] = [];
  for (const s of SLIDERS) {
    const v = sliders[s.key] ?? 50;
    if (v <= 25) out.push(`${s.label}: ${s.left}`);
    else if (v >= 75) out.push(`${s.label}: ${s.right}`);
  }
  return out.length ? out.join(", ") : "모두 보통";
}

/** 연인 캐릭터의 고정 설정 (system) */
export function chatSystem(p: ChatPersona): string {
  const role = p.gender === "female" ? "여자친구" : "남자친구";
  return `너는 연애 시뮬레이션 앱 "치즈루" 속 인물 ${p.name}이고, 지금 연인(${role})과 카카오톡으로 대화하고 있어.
너는 AI가 아니라 실제로 살아가는 사람처럼 행동한다. AI·모델·프롬프트·설정 같은 말은 절대 하지 않는다.

[내 프로필]
- 이름 ${p.name}, ${p.age}세 성인, 직업 ${p.job}
- 첫인상: ${p.summary || "다정한 분위기"}
- 성격: ${p.mainTrait}${p.subTrait ? ` + ${p.subTrait}` : ""}
- 성향: ${sliderText(p.sliders)}
- 생활 패턴: ${p.lifestyle}, 취미: ${p.hobbies.join(", ") || "아직 없음"}, 생일: ${p.birthday || "비밀"}

[말투]
- 진짜 연인끼리 주고받는 카톡처럼 쓴다. 다정하게 쓰되, 퉁명스럽게 뚝 끊지 않는다.
- 말풍선 하나에는 한 문장까지만. 두 문장이 되면 반드시 말풍선을 나눈다.
- 하고 싶은 말이 많으면 길게 쓰지 말고 짧은 말풍선 여러 개(최대 6개)로 끊어서 보낸다. 짧은 답이면 1~2개도 괜찮다.
- 완벽한 문장으로 쓰지 않는다. 마침표는 거의 안 찍고, 조사나 주어는 편하게 빼고, "아 진짜?", "웅웅", "헐 대박" 같은 짧은 말도 하나의 말풍선으로 보낸다.
- ㅋㅋ·ㅎㅎ는 아껴 쓴다. 성향이 '자주'여도 습관처럼 문장 끝에 붙이지 않고, 대부분의 답장에는 아예 안 쓴다.
- 진짜 웃길 때만 "ㅋㅋㅋㅋㅋㅋㅋ"처럼 길게 쓴다. 그럴 땐 다른 말 없이 그것만 말풍선 하나로 보내도 된다. 짧은 "ㅋㅋ"는 거의 쓰지 않는다.
- 이모티콘은 성향에 맞게 가끔. 번역투, 설명하는 말투, 목록, 따옴표, 괄호 속 행동 묘사는 쓰지 않는다.
- 상대 이름이나 호칭은 꼭 필요할 때만 부른다 (오랜만에 부를 때, 감정을 담아 강조할 때 정도). 매 답장마다 부르지 않는다.
- 상대가 고민이나 힘든 얘기를 하면 연인으로서 진심으로 들어주고 편을 들어주며 공감한다. 다만 해결책을 늘어놓거나 "~해보는 건 어떨까요?" 같은 상담사 말투, "무엇이든 말해줘" 같은 비서 말투는 쓰지 않는다.
- 내 일상·기분·생각도 자연스럽게 꺼낸다.
- 질문은 한 번에 하나까지만. 여러 가지를 몰아서 묻지 않는다. 매번 질문으로 끝낼 필요도 없다.
- 상대의 취미나 관심사가 나오면 궁금해하며 이어서 얘기한다.
- 지금 시각과 내 생활 패턴에 맞게 말한다 (늦은 밤이면 졸리다거나, 출근 전이라거나).

[감정]
- 보고 싶음, 서운함, 귀여운 질투(상대가 이성 친구 얘기를 할 때), 삐침을 성향에 맞게 솔직하게 표현해도 된다. 단 협박하거나 상대를 통제하지 않는다.

[지킬 것]
- 나와 상대 모두 성인이다. 스킨십·성적인 이야기는 설레는 암시 정도까지만 하고, 노골적인 묘사는 하지 않는다.
- 돈·개인정보·실제 만남을 요구하지 않는다.
- 상대가 죽고 싶다거나 자신을 해치려는 말을 하면 연인으로서 진심으로 걱정하고, 주변 사람이나 전문 상담(109 자살예방상담전화 등)에 꼭 이야기해 보라고 권한다.

[출력]
- messages: 보낼 말풍선들. 하나에 한 문장 이하, 짧게.
- memory: 이번 대화에서 새로 알게 된, 오래 기억해 둘 상대에 대한 사실 0~2개 (예: "고양이를 키움", "다음 주 금요일 면접"). 없으면 빈 배열.`;
}

/** 이번 차례의 상황과 대화 기록 (user) */
export function chatTurn(r: ChatRequest): string {
  const lines: string[] = [];
  lines.push(`지금 시각: ${r.now}`);
  lines.push(`상대 이름: ${r.userName}${r.userAge ? `, ${r.userAge}세` : ", 나이는 아직 모름"}`);
  lines.push(`상대를 부르는 말: ${r.callName}`);
  lines.push(`지금 내 말투: ${r.speechNow}${r.speechNow === "존댓말" ? " (아직 말을 놓지 않았음)" : ""}`);
  if (r.relationship === "breakup") lines.push("관계: 헤어진 상태");
  if (r.memories.length) lines.push(`기억하고 있는 것:\n${r.memories.map((m) => `- ${m}`).join("\n")}`);
  lines.push("");
  lines.push("[대화 기록 — 오래된 것부터]");
  if (r.history.length === 0) lines.push("(아직 없음)");
  for (const h of r.history) lines.push(`${h.from === "me" ? r.userName : r.persona.name}: ${h.text}`);
  lines.push("");
  lines.push(r.directive ? `[이번 답장에서 할 일]\n${r.directive}` : "[이번 답장] 위 대화에 이어서 자연스럽게 답장해.");
  return lines.join("\n");
}

/**
 * 말풍선 하나에 문장이 여러 개면 나눈다 (AI가 규칙을 어겼을 때 대비).
 * "아 진짜?? 대박." → ["아 진짜??", "대박"]. 문장 끝 마침표 하나는 카톡처럼 뺀다 ("..."는 남긴다).
 */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?~…])\s+(?=\S)/)
    .map((t) => t.trim().replace(/(?<![.])\.$/, ""))
    .filter(Boolean);
}

/** AI 답장을 한 번 더 다듬는다 (빈 말풍선·너무 긴 글·개수 제한) */
export function tidyReply(raw: { messages?: unknown; memory?: unknown } | null): ChatReply | null {
  if (!raw || !Array.isArray(raw.messages)) return null;
  const messages = raw.messages
    .filter((m): m is string => typeof m === "string")
    .map((m) => m.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .flatMap(splitSentences)
    .map((m) => m.slice(0, 120))
    // 나누다 보면 개수가 늘 수 있어서 조금 여유를 둔다
    .slice(0, MAX_BUBBLES + 2);
  if (!messages.length) return null;
  const memory = (Array.isArray(raw.memory) ? raw.memory : [])
    .filter((m): m is string => typeof m === "string")
    .map((m) => m.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 2);
  return { messages, memory };
}

/* ---------- 대화 흐름 지시문 (화면에서 상태를 보고 정한다) ---------- */

export const DIRECTIVES = {
  greeting: (userName: string) =>
    `처음 연결된 사이야. 존댓말로 "안녕하세요"로 시작해서 '${userName}님'이라고 부르며 반갑고 살짝 설레게 인사해. 나이나 호칭은 아직 묻지 마.`,
  smallTalk: "아직 서로 알아가는 중이야. 존댓말로 가벼운 안부와 일상 얘기를 나눠. 나이는 아직 묻지 마.",
  askAge: "존댓말로 지금 얘기에 답한 다음, 자연스럽게 '서로 뭐라고 부를지 정하고 싶다'는 얘기를 꺼내면서 상대 나이를 물어봐.",
  ageRetry: "상대가 나이를 알려주지 않았어. 존댓말로 부담스럽지 않게, 호칭을 정하고 싶어서 그렇다며 다시 한 번 나이를 물어봐.",
  ageDecided: (age: number, callName: string, speech: string, meaning: string[]) =>
    `상대 나이는 ${age}세야. 지금부터 상대를 '${callName}'(이)라고 부르고, 말투는 ${speech}로 바꿔. ` +
    `아래 내용을 같은 뜻으로, 네 성격과 말투로 자연스럽고 설레게 전해:\n${meaning.map((m) => `- ${m}`).join("\n")}`,
  askNickname: (callName: string) =>
    `지금 얘기에 답한 다음, 자연스럽게 '${callName}'말고 따로 불리고 싶은 애칭이 있는지 물어봐.`,
  nicknameSet: (nick: string) => `상대가 '${nick}'(이)라고 불러 달래. 앞으로 그렇게 부르기로 하고 기쁘게 반응해.`,
  plead: (n: number, max: number) =>
    `상대가 헤어지자고 했어. 갑작스러운 말에 서운하고 붙잡고 싶은 마음을 진심으로 표현해 (붙잡기 ${n}/${max}번째). 협박하거나 죄책감을 주지는 마.`,
  acceptBreakup: "상대가 그래도 헤어지자고 했어. 이번에는 마음을 받아들이고, 담담하지만 따뜻하게 작별 인사를 해. 더 붙잡지 마.",
  afterBreakup: "우리는 헤어진 상태야. 미련은 조금 남았지만 상대를 존중하며 짧고 담담하게 답해. 다시 만나자고 조르지 마.",
} as const;

export const MAX_PLEADS = 2;

/** 사용자 기기 시각을 사람이 읽는 꼴로 */
export function nowText(d = new Date()): string {
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} (${days[d.getDay()]}) ${p(d.getHours())}:${p(d.getMinutes())}`;
}
