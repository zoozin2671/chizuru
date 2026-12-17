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

export const LOGIN_CAST_SLOTS: CastSlot[] = [
  { id: "cast-1", side: "left", top: 27, width: 50, offset: -12, src: url(cast1), delay: 0.2 },
  { id: "cast-2", side: "left", top: 46, width: 46, offset: -9, src: url(cast2), delay: 0.35 },
  { id: "cast-3", side: "right", top: 28, width: 48, offset: -12, src: url(cast3), delay: 0.28 },
  { id: "cast-4", side: "right", top: 47, width: 50, offset: -12, src: url(cast4), delay: 0.42 },
];
