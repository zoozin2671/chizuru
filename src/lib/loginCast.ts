// 로그인 화면 양옆에 서는 치즈루 전용 캐릭터 4명 (모두 성인 여성, 오리지널).
// 그림은 /studio 화면에서 만들고, 흰 배경을 지운 뒤 src/assets/login-cast/ 에 넣었다.
// src가 비어 있으면 같은 자리에 실루엣이 보인다.
import cast1 from "@/assets/login-cast/cast-1.webp";
import cast2 from "@/assets/login-cast/cast-2.webp";
import cast3 from "@/assets/login-cast/cast-3.webp";
import cast4 from "@/assets/login-cast/cast-4.webp";

type Img = string | { src: string };
const url = (i: Img) => (typeof i === "string" ? i : i.src);

export interface CastSlot {
  id: string;
  /** 화면 안 위치 (top/width/offset은 %로) */
  side: "left" | "right";
  top: number;
  width: number;
  offset: number;
  src: string;
  delay: number;
}

// 레퍼런스(사용자가 만든 로그인 화면 시안)대로: 뒷줄 1번(왼쪽)·4번(오른쪽), 앞줄 2번(왼쪽)·3번(오른쪽).
// 배열 순서가 그리는 순서라 뒤에 올수록 앞에 보인다.
export const LOGIN_CAST_SLOTS: CastSlot[] = [
  { id: "cast-1", side: "left", top: 37.9, width: 42.6, offset: 0, src: url(cast1), delay: 0.2 },
  { id: "cast-4", side: "right", top: 40, width: 38, offset: 0, src: url(cast4), delay: 0.28 },
  { id: "cast-2", side: "left", top: 54.5, width: 48, offset: 0, src: url(cast2), delay: 0.35 },
  { id: "cast-3", side: "right", top: 59, width: 41, offset: -1, src: url(cast3), delay: 0.42 },
];
