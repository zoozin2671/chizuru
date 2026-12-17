// 캐릭터 생성 엔진의 프롬프트. 서버에서만 AI에 보내지만, 순수 함수라 테스트하기 쉽게 따로 둔다.
import type { PartnerGender } from "../types";
import { MAX_AGE, MIN_AGE, stripBanned } from "./safety";

/** 화면 → 서버로 보내는 후보 생성 요청 */
export interface CandidateRequest {
  gender: PartnerGender;
  /** 고른 애니 캐릭터 (참고용. 이름은 AI에게 외형 특징을 뽑는 데만 쓰고, 그림 프롬프트에는 넣지 않는다) */
  anime: { name: string; series?: string; description?: string }[];
  /** 외형 설문 결과: 항목 키 → 고른 값들 (비어 있으면 상관없음) */
  appearance: Record<string, string[]>;
  /** 다시 만들기 때 적은 한 줄 요청 */
  request?: string;
  /** 다시 만들기 때 고른 후보 (그 후보를 바탕으로 고쳐 달라는 뜻) */
  basedOn?: { name: string; visual: string } | null;
  /** 이미 보여 준 이름 (겹치지 않게) */
  avoidNames?: string[];
}

/** AI가 만든 후보 한 명의 설정 (그림 전) */
export interface ProfileDraft {
  name: string;
  age: number;
  job: string;
  summary: string;
  tags: string[];
  /** 그림 프롬프트용 영어 외형 묘사 (금지어 제거 후) */
  visual: string;
}

const LABELS: Record<string, string> = {
  face: "얼굴형",
  eyes: "눈",
  eyeColor: "눈동자 색",
  skin: "피부톤",
  height: "키",
  body: "체형",
  hairLength: "머리 길이",
  hairStyle: "머리 스타일",
  hairColor: "머리 색",
  fashion: "패션",
  mood: "분위기",
  features: "특징",
  ageLook: "나이대",
};

export const PROFILE_SYSTEM = `너는 연애 시뮬레이션 앱 "치즈루"의 캐릭터 디자이너야.
사용자의 취향 설문을 보고, 사용자의 연인이 될 오리지널 캐릭터 후보 4명을 만든다.

가장 중요한 목표: 4명 모두 "대중에게 엄청난 인기를 끌 것 같은" 매력적인 2D 캐릭터여야 한다. 인기 애니·게임의 히로인(남자라면 남주인공)처럼 한눈에 반할 만큼 예쁘고(잘생기고) 호감 가는 얼굴, 세련된 머리 모양과 옷차림, 눈에 띄는 매력 포인트를 갖게 디자인한다. visual에도 이 매력이 그림 AI에 잘 전달되도록 "very beautiful", "charming", "popular anime heroine-level appeal" 같은 표현을 꼭 넣는다.

반드시 지킬 것:
- 4명 모두 성인이다. 나이는 ${MIN_AGE}~${MAX_AGE}세. 동안이어도 되지만 학생·교복·학교·미성년·어린아이 같은 묘사는 절대 하지 않는다. 직업에도 학생(고등학생·대학생 신입생 등)을 쓰지 않는다. 대학원생, 직장인, 자영업자 등은 괜찮다.
- 참고 애니 캐릭터가 있으면 그 캐릭터를 그대로 따라 하지 말고, 머리색·눈매·분위기 같은 큰 특징만 섞어서 새로운 사람을 만든다. 원작의 이름, 상징적인 의상, 장신구, 문신, 무기, 마크는 쓰지 않는다.
- 기본 취향: 설문에서 피부톤을 따로 고르지 않았으면 4명 모두 뽀얀 하얀 피부로 한다. 나이대를 따로 고르지 않았으면 4명 중 3명 이상은 동안 얼굴(부드러운 얼굴선, 크고 맑은 눈)로 하되, 몸은 분명한 성인 체형으로 한다. 사용자가 피부톤이나 나이대를 직접 고르면 그 선택을 따른다.
- 나이대 설문: "동안인 20세"는 나이를 20세로 하고 얼굴만 앳되고 귀여운 동안으로 그린다(몸과 옷차림은 분명한 성인, 학생처럼 보이게 하지 않는다). "20대 초반"은 20~23세, "20대 중반"은 24~26세, "20대 후반"은 27~29세, "30대 이상"은 30세 이상. 여러 개를 고르면 4명에게 나눠 반영한다.
- 4명은 서로 확실히 달라 보여야 한다 (머리 모양·색·분위기·패션을 골고루). 설문에서 여러 값을 고른 항목은 4명에게 나눠 반영한다.
- 이름은 한국식 이름 두 글자(성 없이). 흔하지만 예쁜 이름.
- 직업은 현실적인 한국 직업. 4명 모두 다르게.
- summary: 첫인상을 한 문장(30자 안팎)으로. 예: "웃을 때 눈이 휘어지는 다정한 분위기"
- tags: 외형 특징 짧은 말 3개 (예: "흑발 장발", "고양이상", "니트 차림"). 이름·나이·직업은 넣지 않는다.
- visual: 그림 AI에 넘길 영어 외형 묘사 (40~70 단어). 얼굴형, 눈, 눈동자 색, 머리 길이·스타일·색, 피부톤(기본은 "fair porcelain skin"), 체형(성인 체형), 옷차림(평상복·직장인 옷 등 성인 사복), 표정, 분위기를 쉼표로 나열한다. 나이를 숫자로 쓰지 말고 "adult woman" / "adult man" 으로 시작한다.`;

/** 설문 결과를 AI가 읽기 쉬운 문장으로 */
export function describeRequest(req: CandidateRequest): string {
  const lines: string[] = [];
  lines.push(`연인 성별: ${req.gender === "female" ? "여성 (여자친구)" : "남성 (남자친구)"}`);

  const anime = req.anime.slice(0, 5);
  if (anime.length) {
    lines.push("참고 애니 캐릭터 (외형 느낌만 참고):");
    for (const a of anime) {
      const desc = a.description ? ` — 소개: ${stripBanned(a.description).slice(0, 300)}` : "";
      lines.push(`- ${a.name}${a.series ? ` (${a.series})` : ""}${desc}`);
    }
  } else {
    lines.push("참고 애니 캐릭터: 없음");
  }

  const prefs = Object.entries(req.appearance)
    .filter(([, v]) => v && v.length)
    .map(([k, v]) => `- ${LABELS[k] ?? k}: ${v.join(", ")}`);
  lines.push(prefs.length ? `외형 설문:\n${prefs.join("\n")}` : "외형 설문: 모두 상관없음");

  if (req.basedOn) {
    lines.push(`이번엔 이 후보를 바탕으로 조금씩 다르게 4명을 만든다: ${req.basedOn.name} — ${req.basedOn.visual}`);
  }
  if (req.request) lines.push(`사용자의 추가 요청: "${req.request}" (안전 규칙에 어긋나면 그 부분은 무시)`);
  if (req.avoidNames?.length) lines.push(`이미 쓴 이름이라 피할 것: ${req.avoidNames.slice(-16).join(", ")}`);
  return lines.join("\n");
}

/** 그림체 고정 문구 (2D 애니풍, 성인) */
const STYLE =
  "High-quality 2D anime illustration, clean line art, soft cel shading, bright pastel colors, " +
  "gentle sunlight. Original character, not based on any existing anime. " +
  "Extremely attractive, charming character design with the broad mass appeal of a hugely popular anime protagonist.";

/** 기본 취향: 뽀얀 피부 + 동안 얼굴(어디까지나 성인). 설문이나 묘사가 다른 피부톤을 말하면 그쪽이 우선. */
export const DEFAULT_LOOK =
  "Unless the appearance above says otherwise: fair, porcelain-white skin with a soft rosy blush, " +
  "and a youthful-looking face with soft features and large clear eyes, while the body and proportions stay clearly adult.";

const ADULT_GUARD =
  "The character is clearly an adult in their twenties or thirties with mature adult proportions and an adult face. " +
  "Wearing everyday adult casual or office clothes. No school uniform, no school setting, no text, no logo, no watermark, no signature.";

/** 후보 프로필 사진 프롬프트 (정사각형, 상반신) */
export function portraitPrompt(gender: PartnerGender, visual: string): string {
  const who = gender === "female" ? "an adult woman" : "an adult man";
  return [
    `${STYLE}`,
    `Upper-body portrait of ${who}, facing the viewer with a warm, natural expression, centered, head and shoulders fully in frame.`,
    `Appearance: ${stripBanned(visual)}.`,
    DEFAULT_LOOK,
    "Background: soft blurred sunny beach with blue sky and light sea, simple and uncluttered.",
    ADULT_GUARD,
  ].join("\n");
}

/** 로그인 화면용 치즈루 전용 캐릭터 (오리지널, 모두 성인). 배경 없이 그려 화면 양옆에 얹는다. */
export interface LoginCastMember {
  id: string;
  gender: PartnerGender;
  side: "left" | "right";
  pose: string;
  visual: string;
}

/** 2026-12-17 사용자 결정: 레퍼런스처럼 여자 4명 (모두 성인, 오리지널) */
export const LOGIN_CAST: LoginCastMember[] = [
  {
    id: "cast-1",
    gender: "female",
    side: "left",
    pose: "leaning in from the left edge of the frame, waving cheerfully toward the viewer with one hand",
    visual:
      "adult woman, long wavy honey-blonde hair with a small side braid, bright amber eyes, cheerful wide smile, fair porcelain-white skin, slim adult figure, white off-shoulder summer blouse, small shell earrings",
  },
  {
    id: "cast-2",
    gender: "female",
    side: "left",
    pose: "standing at the left edge, slightly turned, giving a sweet, gentle smile and a small shy wave close to her chest",
    visual:
      "adult woman, chestnut-brown medium bob hair with a few loose strands, warm brown eyes, soft round eyes with long lashes, fair porcelain-white skin with rosy cheeks, slender graceful adult figure, pale yellow ruffled chiffon blouse and a flowy white midi skirt, thin gold anklet",
  },
  {
    id: "cast-3",
    gender: "female",
    side: "right",
    pose: "peeking in from the right edge of the frame with a gentle shy smile, hand near her cheek",
    visual:
      "adult woman, long straight black hair with soft bangs, calm violet eyes, fair porcelain-white skin, elegant adult figure, pastel pink knit cardigan over a simple sundress, small pearl hairpin",
  },
  {
    id: "cast-4",
    gender: "female",
    side: "right",
    pose: "standing at the right edge of the frame, tucking a strand of hair behind her ear with a soft, elegant smile",
    visual:
      "adult woman, long silver-white hair loosely tied in a low side ponytail with a satin ribbon, gentle droopy blue eyes, fair porcelain-white skin with a light blush, slender graceful adult figure, soft lavender lace blouse and a flowing pleated long skirt, small pearl earrings",
  },
];

export function loginCastPrompt(m: LoginCastMember): string {
  return [
    STYLE,
    `Waist-up character art of ${m.gender === "female" ? "an adult woman" : "an adult man"}, ${m.pose}.`,
    `Appearance: ${m.visual}.`,
    DEFAULT_LOOK,
    "Isolated character on a plain fully transparent background, no scenery, no shadow on the ground, character only.",
    ADULT_GUARD,
  ].join("\n");
}
