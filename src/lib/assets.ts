// 이미지 파일. Next.js 빌드에서는 {src} 객체, 한 장짜리 미리보기 빌드에서는 data: 문자열이 된다.
import beachImg from "@/assets/beach.jpg";
import logoImg from "@/assets/chizuru-logo.webp";
import hexImg from "@/assets/zs-hex.webp";
import plusImg from "@/assets/zs-plus.webp";
import textImg from "@/assets/zs-text.webp";
import wideImg from "@/assets/zs-wide.webp";

type Img = string | { src: string };
const url = (i: Img) => (typeof i === "string" ? i : i.src);

export const IMG = {
  beach: url(beachImg),
  logo: url(logoImg),
  zsHex: url(hexImg),
  zsPlus: url(plusImg),
  zsText: url(textImg),
  zsWide: url(wideImg),
};
