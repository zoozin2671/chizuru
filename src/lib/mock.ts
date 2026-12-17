// 1단계 시안용 가짜 데이터. 2단계에서 AniList 검색과 AI 생성으로 바뀐다.
import type { AnimeCharacter, Candidate, PartnerGender } from "./types";

/** 애니 캐릭터 검색 결과 예시 (실제 작품·캐릭터가 아닌 가상 데이터) */
export const MOCK_ANIME: AnimeCharacter[] = [
  { id: 1, name: "하루카 미오", nameNative: "春香 澪", series: "별빛 카페 일지", hair: "#2b2230" },
  { id: 2, name: "아마네 리코", nameNative: "天音 莉子", series: "달의 정원", hair: "#c98b5a" },
  { id: 3, name: "시라유키 렌", nameNative: "白雪 蓮", series: "겨울 왕국의 기사", hair: "#d9dce6" },
  { id: 4, name: "카스가 노아", nameNative: "春日 ノア", series: "도쿄 야경 탐정", hair: "#7a4b8c" },
  { id: 5, name: "유즈키 사쿠라", nameNative: "柚木 さくら", series: "벚꽃길 레시피", hair: "#f2a7bb" },
  { id: 6, name: "쿠로세 카이토", nameNative: "黒瀬 海斗", series: "심야 라디오", hair: "#1d1d2b" },
  { id: 7, name: "아오이 하루토", nameNative: "葵 陽翔", series: "여름 바다 스케치", hair: "#3c6fb0" },
  { id: 8, name: "미나세 유이", nameNative: "水瀬 唯", series: "별빛 카페 일지", hair: "#e8c36a" },
  { id: 9, name: "코노에 츠바사", nameNative: "近衛 翼", series: "은빛 검의 맹세", hair: "#9aa3b5" },
  { id: 10, name: "히나타 아카리", nameNative: "日向 灯", series: "작은 꽃집", hair: "#e07b4f" },
  { id: 11, name: "세나 루이", nameNative: "瀬名 瑠衣", series: "도쿄 야경 탐정", hair: "#3b2b26" },
  { id: 12, name: "토와 시온", nameNative: "永遠 紫苑", series: "달의 정원", hair: "#a58bd6" },
];

export function searchAnime(query: string): AnimeCharacter[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits = MOCK_ANIME.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.nameNative.includes(q) ||
      c.series.toLowerCase().includes(q),
  );
  // 시안에서는 어떤 글자를 쳐도 결과가 보이도록, 맞는 게 없으면 앞쪽 몇 개를 보여준다.
  return hits.length > 0 ? hits : MOCK_ANIME.slice(0, 6);
}

/** 외형 세부 옵션. 그림체는 2D 애니풍으로 고정. 모든 항목 여러 개 선택 가능, "상관없음" 포함 */
export const NO_PREF = "상관없음";

export interface OptionCategory {
  key: string;
  label: string;
  options: string[];
}

export const APPEARANCE_CATEGORIES: OptionCategory[] = [
  { key: "face", label: "얼굴형", options: ["계란형", "둥근형", "갸름한 V라인", "각진형"] },
  { key: "eyes", label: "눈", options: ["큰 눈", "고양이상", "강아지상", "쌍꺼풀 있음", "무쌍"] },
  { key: "eyeColor", label: "눈동자 색", options: ["검정", "갈색", "파랑", "초록", "보라", "빨강"] },
  { key: "skin", label: "피부톤", options: ["밝은 편", "중간", "태닝"] },
  { key: "height", label: "키", options: ["작은 편", "보통", "큰 편"] },
  { key: "body", label: "체형", options: ["마른", "보통", "탄탄한"] },
  { key: "hairLength", label: "머리 길이", options: ["숏", "단발", "중단발", "장발"] },
  { key: "hairStyle", label: "머리 스타일", options: ["생머리", "웨이브", "묶음", "앞머리 있음", "앞머리 없음"] },
  { key: "hairColor", label: "머리 색", options: ["흑발", "갈색", "금발", "은발", "핑크", "기타 색"] },
  { key: "fashion", label: "패션", options: ["캐주얼", "스트릿", "단정", "러블리", "시크"] },
  { key: "mood", label: "분위기", options: ["청순", "발랄", "성숙", "도도"] },
  { key: "features", label: "특징", options: ["안경", "점", "보조개", "피어싱", "귀걸이"] },
  { key: "ageLook", label: "나이대 (모두 성인)", options: ["동안인 성인", "20대", "30대 이상"] },
];

const HAIR_BY_LABEL: Record<string, string> = {
  흑발: "#231c26",
  갈색: "#7a4a2e",
  금발: "#e3c16f",
  은발: "#cfd3de",
  핑크: "#f0a1b8",
  "기타 색": "#7d6bc4",
};

const FEMALE_NAMES = ["서윤", "하린", "지아", "유나", "채원", "소율", "다인", "예린"];
const MALE_NAMES = ["도윤", "시우", "이준", "태오", "윤호", "건우", "재민", "하람"];
export const JOBS = ["UX 디자이너", "카페 사장", "대학원생(심리학)", "출판사 편집자", "간호사", "게임 기획자", "필라테스 강사", "회사원(마케팅)", "해양생물학 대학원생", "서핑 강사", "제빵사", "사진작가", "웹툰 작가", "수의사", "바리스타", "작곡가"];
const VIBES = [
  { mood: "청순", tags: ["흑발 장발", "강아지상", "단정한 니트"], bg: ["#ffe1ea", "#fff3e6"] as [string, string] },
  { mood: "시크", tags: ["단발", "고양이상", "블랙 코트"], bg: ["#e6e1f7", "#f7e9f0"] as [string, string] },
  { mood: "발랄", tags: ["웨이브 중단발", "큰 눈", "캐주얼 후드"], bg: ["#fff0d9", "#ffe1ea"] as [string, string] },
  { mood: "성숙", tags: ["긴 웨이브", "보조개", "셔츠 차림"], bg: ["#dff1ec", "#f3e8f7"] as [string, string] },
  { mood: "도도", tags: ["은발 숏컷", "피어싱", "스트릿"], bg: ["#e3ecfa", "#f6e6ef"] as [string, string] },
  { mood: "따뜻", tags: ["갈색 생머리", "안경", "러블리 원피스"], bg: ["#fbe7d8", "#fbe1ea"] as [string, string] },
];

/** 후보 4명 만들기 (회차마다 조금씩 다르게) */
export function makeCandidates(
  gender: PartnerGender,
  round: number,
  hairPref: string[] | undefined,
): Candidate[] {
  const names = gender === "female" ? FEMALE_NAMES : MALE_NAMES;
  const prefHair = hairPref?.find((h) => HAIR_BY_LABEL[h]);
  const hairs = ["#231c26", "#7a4a2e", "#e3c16f", "#cfd3de", "#5b3a6e", "#f0a1b8"];
  return Array.from({ length: 4 }, (_, i) => {
    const k = (round * 4 + i) % 8;
    const vibe = VIBES[(round * 3 + i) % VIBES.length];
    return {
      id: `r${round}-${i}`,
      name: names[k],
      age: 22 + ((round * 5 + i * 3) % 9), // 22~30세, 모두 성인
      job: JOBS[k],
      summary: `${vibe.mood}한 분위기의 ${vibe.tags[0]}`,
      tags: vibe.tags,
      hair: prefHair ? HAIR_BY_LABEL[prefHair] : hairs[(round + i) % hairs.length],
      skin: ["#f9dccb", "#f3cdb4", "#eabf9f", "#f6d5c2"][i],
      bg: vibe.bg,
    };
  });
}

export const MAIN_TRAITS = ["다정", "츤데레", "귀여움", "쿨", "장난꾸러기", "차분", "털털", "수줍음"];

export interface SliderDef {
  key: string;
  label: string;
  left: string;
  right: string;
  group: string;
}

export const SLIDERS: SliderDef[] = [
  { group: "말투", key: "emoji", label: "이모티콘 양", left: "거의 안 씀", right: "많이 씀" },
  { group: "말투", key: "laugh", label: "ㅋㅋ·ㅎㅎ 빈도", left: "가끔", right: "자주" },
  { group: "말투", key: "spelling", label: "맞춤법", left: "편하게", right: "정확하게" },
  { group: "연락 스타일", key: "replySpeed", label: "답장 속도", left: "칼답", right: "느긋" },
  { group: "연락 스타일", key: "firstText", label: "선톡 빈도", left: "적음", right: "많음" },
  { group: "연락 스타일", key: "clingy", label: "연락 집착도", left: "쿨", right: "연락 자주 원함" },
  { group: "감정 표현", key: "affection", label: "애정 표현", left: "은근히", right: "듬뿍" },
  { group: "감정 표현", key: "jealousy", label: "질투", left: "거의 없음", right: "많이" },
  { group: "감정 표현", key: "sulky", label: "삐침", left: "금방 풀림", right: "잘 삐침" },
  { group: "감정 표현", key: "hurt", label: "서운함 표현", left: "돌려서", right: "솔직하게" },
  { group: "대화 성향", key: "talkStyle", label: "대화 성향", left: "질문 많이", right: "자기 얘기 많이" },
  { group: "대화 성향", key: "tone", label: "분위기", left: "진지함", right: "가벼움" },
];

export const HOBBIES = ["게임", "카페 투어", "운동", "음악", "애니", "요리", "여행", "영화", "독서", "사진", "산책", "맛집"];
export const LIFESTYLES = ["아침형", "보통", "야행성"];

/** 사용자가 말을 걸면 돌아오는 답장 예시 (나눠 보내기 시연용) */
export const REPLY_SCRIPTS: string[][] = [
  ["헐 진짜?", "ㅋㅋㅋㅋ 아 웃겨", "나도 오늘 비슷한 일 있었는데 나중에 얘기해줄게"],
  ["아 그거 완전 좋다", "다음에 같이 가자! 약속한 거다 ㅎㅎ"],
  ["음 난 솔직히 그건 좀 별로였어 ㅋㅋ", "근데 너가 좋다니까 다시 볼까 싶기도 하고"],
  ["잠깐만 팀장님이 부름 ㅠㅠ", "아 미안 방금 봤어!", "뭐라고 했었지? 다시 말해줘"],
  ["오늘따라 너 보고 싶다", "주말에 시간 돼?"],
];

export const BREAKUP_SCRIPT = {
  checkIn: ["잘 지내?"],
  replies: [
    ["응 나도 그럭저럭 지내", "갑자기 연락해서 놀랐지… 그냥 생각나서"],
    ["그랬구나", "혹시… 다시 만날 생각은 없어?"],
  ],
};

export const MOCK_MEMORIES = [
  { id: "k1", text: "오이를 싫어함", tag: "취향" },
  { id: "k2", text: "12월 19일(금) 면접 있음", tag: "일정" },
  { id: "k3", text: "평소 새벽 1시쯤 잠", tag: "생활" },
  { id: "k4", text: "주말엔 주로 게임을 함", tag: "취미" },
  { id: "k5", text: "힘들 땐 조언보다 공감을 원함", tag: "성격" },
];

/** 받침에 따라 조사 고르기: 서윤 → 서윤과, 하린 → 하린과, 지아 → 지아와 */
export function josa(word: string, withBatchim: string, without: string) {
  const last = word.charCodeAt(word.length - 1);
  const has = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  return `${word}${has ? withBatchim : without}`;
}

/** 받침이 있으면 "이" 붙이기: 주진 → 주진이라고, 자기 → 자기라고 */
export function withRago(word: string) {
  const last = word.charCodeAt(word.length - 1);
  const hasBatchim = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  return `${word}${hasBatchim ? "이라고" : "라고"}`;
}

/** 첫 선톡: 톡방이 열리면 상대가 먼저 인사한다 */
export function greetingLines(speech: "반말" | "존댓말", userName: string): string[] {
  const who = `${userName}님`;
  return speech === "존댓말"
    ? ["안녕하세요!", `${who} 맞으시죠? ㅎㅎ`, "연락 기다리고 있었어요. 오늘 하루는 어땠어요?"]
    : ["안녕!", `${who} 맞지? ㅎㅎ`, "연락 기다리고 있었어. 오늘 하루는 어땠어?"];
}

/** 애칭 묻기: 시안에서는 내가 메시지를 3번 보낸 뒤 상대가 먼저 물어본다 */
export const NICK_ASK_AFTER = 3;
export function nickAskLines(speech: "반말" | "존댓말", userName: string): string[] {
  return speech === "존댓말"
    ? ["아 근데요", `계속 '${userName}님'이라고 부르니까 좀 어색한 것 같아요 ㅎㅎ`, "혹시 제가 뭐라고 불러 드리면 좋을까요?"]
    : ["아 근데", `우리 계속 '${userName}님'이라고 부르는 거 좀 어색하지 않아? ㅎㅎ`, "뭐라고 불러줬으면 좋겠어?"];
}
export function parseNickname(text: string) {
  return text
    .replace(/[~!.?ㅎㅋ\s]+$/g, "")
    .replace(/(이라고|라고)?\s*(불러\s*줘|불러\s*주세요|불러\s*줄래|불러)$/, "")
    .replace(/(이라고|라고)$/, "")
    .replace(/^['"‘“]|['"’”]$/g, "")
    .trim()
    .slice(0, 8);
}
export function nickReplyLines(speech: "반말" | "존댓말", nick: string): string[] {
  return speech === "존댓말"
    ? [`좋아요 ㅎㅎ 이제부터 ${withRago(nick)} 부를게요!`, "왠지 더 가까워진 느낌이에요"]
    : [`좋아 ㅎㅎ 이제부터 ${withRago(nick)} 부를게!`, `${nick}~ 벌써 입에 붙는다`];
}

/** 카카오톡식 프로필의 상태 메시지 예시 */
export const STATUS_MESSAGES = ["오늘 바다 색 진짜 예쁘다", "파도 소리 들으면서 산책 중", "선크림 꼭 바르기 ☀️", "주말엔 바다 보러 갈래"];

/** 크레딧 모으기(시안): 화면에 보이는 글자를 그대로 입력하면 보상 */
export const EARN_PHRASE = "이진성짱";
