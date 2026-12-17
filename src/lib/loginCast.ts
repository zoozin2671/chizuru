// 로그인 화면 양옆에 서는 치즈루 전용 캐릭터 4명 (모두 성인 여성, 오리지널).
// 그림은 /studio 화면에서 만든 뒤 src/assets/login-cast/ 에 넣고 아래 src를 채운다.
// src가 비어 있으면 같은 자리에 실루엣이 보인다.
export interface CastSlot {
  id: string;
  /** 화면 안 위치 (left/top/width는 %로) */
  side: "left" | "right";
  top: number;
  width: number;
  offset: number;
  src: string;
  delay: number;
}

export const LOGIN_CAST_SLOTS: CastSlot[] = [
  { id: "cast-1", side: "left", top: 30, width: 50, offset: -12, src: "", delay: 0.2 },
  { id: "cast-2", side: "left", top: 54, width: 48, offset: -14, src: "", delay: 0.35 },
  { id: "cast-3", side: "right", top: 32, width: 48, offset: -12, src: "", delay: 0.28 },
  { id: "cast-4", side: "right", top: 55, width: 50, offset: -14, src: "", delay: 0.42 },
];
