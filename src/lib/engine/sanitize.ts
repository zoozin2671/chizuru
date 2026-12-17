// AI가 만든 후보 설정을 안전 규칙에 맞게 한 번 더 거른다
import type { CandidateRequest, ProfileDraft } from "./prompts";
import { clampAge, fitAgeToLooks, hasBanned, stripBanned } from "./safety";

export interface RawDraft {
  name: string;
  age: number;
  job: string;
  summary: string;
  tags: string[];
  visual: string;
}

/** AI가 만든 값을 한 번 더 걸러서 안전 규칙을 지키게 한다 */
export function sanitizeDraft(
  d: RawDraft,
  gender: CandidateRequest["gender"],
  ageLooks?: string[],
  index = 0,
): ProfileDraft {
  const lead = gender === "female" ? "adult woman" : "adult man";
  let visual = stripBanned(d.visual).slice(0, 700);
  if (!/^adult (woman|man)/i.test(visual)) visual = `${lead}, ${visual}`;
  const job = hasBanned(d.job) ? "회사원" : d.job.slice(0, 20);
  return {
    name: d.name.replace(/[^가-힣]/g, "").slice(0, 4) || "하린",
    age: fitAgeToLooks(clampAge(d.age), ageLooks, index),
    job,
    summary: stripBanned(d.summary).slice(0, 60),
    tags: d.tags.map((t) => t.slice(0, 12)).filter((t) => t && !hasBanned(t)).slice(0, 3),
    visual,
  };
}

