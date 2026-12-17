// 키가 없을 때(또는 정적 미리보기에서) 쓰는 예시 후보. 실제 AI 결과와 같은 모양으로 돌려준다.
import { makeCandidates } from "../mock";
import type { CandidateRequest, ProfileDraft } from "./prompts";

const HAIR_EN: Record<string, string> = {
  "#231c26": "long black hair",
  "#7a4a2e": "brown hair",
  "#e3c16f": "honey-blonde hair",
  "#cfd3de": "silver hair",
  "#5b3a6e": "dark plum hair",
  "#f0a1b8": "soft pink hair",
  "#7d6bc4": "lavender hair",
};

const TAG_HAIR: [RegExp, string][] = [
  [/흑발/, "long black hair"],
  [/은발/, "silver hair"],
  [/금발/, "honey-blonde hair"],
  [/갈색/, "brown hair"],
];

let round = 0;

export function mockDrafts(req: Pick<CandidateRequest, "gender" | "appearance">): ProfileDraft[] {
  round += 1;
  const lead = req.gender === "female" ? "adult woman" : "adult man";
  return makeCandidates(req.gender, round, req.appearance.hairColor).map((c) => ({
    name: c.name,
    age: c.age,
    job: c.job,
    summary: c.summary,
    tags: c.tags,
    visual: `${lead}, ${TAG_HAIR.find(([re]) => c.tags.some((t) => re.test(t)))?.[1] ?? HAIR_EN[c.hair] ?? "dark hair"}, casual adult clothes, warm smile`,
  }));
}
