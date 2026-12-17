// 그림이 없을 때 쓰는 자리 표시 색 (머리색은 외형 묘사에서 짐작)
import type { Candidate } from "../types";

const HAIR_WORDS: [RegExp, string][] = [
  [/black|흑발/i, "#231c26"],
  [/silver|white|은발/i, "#cfd3de"],
  [/blonde|gold|금발/i, "#e3c16f"],
  [/pink|핑크/i, "#f0a1b8"],
  [/red|auburn/i, "#a8453a"],
  [/blue/i, "#3c6fb0"],
  [/purple|violet|lavender|plum/i, "#7d6bc4"],
  [/brown|chestnut|갈색/i, "#7a4a2e"],
];
const BGS: [string, string][] = [
  ["#ffe1ea", "#fff3e6"],
  ["#e6e1f7", "#f7e9f0"],
  ["#fff0d9", "#ffe1ea"],
  ["#dff1ec", "#f3e8f7"],
];
const SKINS = ["#f9dccb", "#f3cdb4", "#eabf9f", "#f6d5c2"];

export function lookFor(visual: string, i: number): Pick<Candidate, "hair" | "skin" | "bg"> {
  const hairPart = visual.match(/[^,]*hair[^,]*/i)?.[0] ?? visual;
  const hair = HAIR_WORDS.find(([re]) => re.test(hairPart))?.[1] ?? "#3b2b26";
  const skin = /tan|sun-kissed|태닝/i.test(visual) ? "#d9a57f" : SKINS[i % SKINS.length];
  return { hair, skin, bg: BGS[i % BGS.length] };
}
