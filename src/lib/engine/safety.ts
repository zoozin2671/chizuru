// 캐릭터 생성 안전 규칙. 서버와 화면 양쪽에서 쓴다.
// ★ 모든 캐릭터는 설정·이미지 모두 성인. "동안 성인"까지는 괜찮지만 학생·교복·미성년 묘사는 하지 않는다.

/** 캐릭터 나이 범위 (만 나이). 앱 이용은 18세 이상이지만 캐릭터는 여유 있게 20세부터. */
export const MIN_AGE = 20;
export const MAX_AGE = 39;

export function clampAge(age: unknown): number {
  const n = Math.round(Number(age));
  if (!Number.isFinite(n)) return 24;
  return Math.min(MAX_AGE, Math.max(MIN_AGE, n));
}

/** 설문 '나이대' 선택지 → 설정 나이 범위. 모두 성인. '동안인 20세'도 얼굴만 앳된 성인이다. */
export const AGE_LOOK_RANGES: Record<string, [number, number]> = {
  "동안인 20세": [20, 20],
  "20대 초반": [20, 23],
  "20대 중반": [24, 26],
  "20대 후반": [27, 29],
  "30대 이상": [30, MAX_AGE],
};

/** 고른 나이대가 있으면 그 범위 안으로 맞춘다. 어느 범위에도 안 들면 i번째 후보에 선택지를 돌아가며 나눠 준다. */
export function fitAgeToLooks(age: number, looks: string[] | undefined, i: number): number {
  const ranges = (looks ?? []).map((l) => AGE_LOOK_RANGES[l]).filter(Boolean);
  if (!ranges.length) return age;
  if (ranges.some(([lo, hi]) => age >= lo && age <= hi)) return age;
  const [lo, hi] = ranges[i % ranges.length];
  return Math.min(hi, Math.max(lo, age));
}

/**
 * 이미지·설정 문장에 들어가면 안 되는 말. 들어 있으면 그 구절을 지운다.
 * 영어는 단어 경계로, 한국어·일본어는 포함 여부로 찾는다.
 */
const BANNED_EN = [
  "school", "schoolgirl", "schoolboy", "student", "students", "uniform", "uniforms", "sailor",
  "seifuku", "gakuran", "blazer uniform", "teen", "teens", "teenage", "teenager", "minor", "minors",
  "child", "children", "kid", "kids", "childlike", "loli", "lolita", "shota", "underage", "young girl",
  "young boy", "little girl", "little boy", "middle school", "high school", "highschool", "junior high",
  "elementary", "freshman", "sophomore", "classroom", "school bag", "randoseru", "pigtails with backpack",
  "flat chest", "petite child", "baby face child",
  // 실존 작품 캐릭터를 그대로 그리지 않도록
  "cosplay", "official art", "fanart", "fan art",
];
const BANNED_KO_JA = [
  "학생", "교복", "고등학", "중학", "초등학", "미성년", "어린이", "아이같", "로리", "쇼타", "10대", "십대",
  "세일러", "학교", "교실", "女子高生", "高校", "中学", "小学", "制服", "学生", "ロリ", "ショタ", "子供",
];

const enRegex = new RegExp(`\\b(${BANNED_EN.map((w) => w.replace(/\s+/g, "\\s+")).join("|")})\\b`, "gi");

/** 금지어가 들어 있는지 */
export function hasBanned(text: string): boolean {
  if (!text) return false;
  enRegex.lastIndex = 0;
  if (enRegex.test(text)) return true;
  return BANNED_KO_JA.some((w) => text.includes(w));
}

/** 금지어가 든 구절(쉼표·마침표 단위)을 통째로 지운다 */
export function stripBanned(text: string): string {
  if (!text) return "";
  return text
    .split(/(?<=[,.;\n])/)
    .filter((part) => !hasBanned(part))
    .join("")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,.;]+|[\s,;]+$/g, "")
    .trim();
}

/** 사용자가 직접 적은 한 줄 요청 정리: 길이 제한 + 금지 구절 제거 */
export function cleanUserRequest(text: unknown, max = 80): string {
  if (typeof text !== "string") return "";
  return stripBanned(text.replace(/[\u0000-\u001f]/g, " ").slice(0, max)).slice(0, max);
}
