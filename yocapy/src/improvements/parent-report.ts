/**
 * Parent and teacher report built from the mastery state. Plain data plus
 * ready-made sentences in English and Swedish, so the UI only has to render it.
 */
import { LESSONS, type LessonId } from "../math-engine.ts";
import { type MasteryState, skillStatus, practiceOrder, type SkillStatus, isoDate } from "./mastery.ts";

export type Lang = "en" | "sv";

const SKILL_NAMES: Record<Lang, Record<string, string>> = {
  en: { addition: "Addition", subtraction: "Subtraction", numberBonds: "Number bonds to 10", numberLines: "Number lines", comparing: "Comparing quantities", money: "Numbers & money", missingNumbers: "Missing numbers", doubling: "Doubling", halves: "Halves & sharing", geometry: "Geometric shapes" },
  sv: { addition: "Addition", subtraction: "Subtraktion", numberBonds: "Tiokompisar", numberLines: "Tallinjen", comparing: "Jämföra mängder", money: "Tal & pengar", missingNumbers: "Saknade tal", doubling: "Dubbelt", halves: "Hälften & dela lika", geometry: "Geometriska former" },
};

const STATUS: Record<Lang, Record<SkillStatus, string>> = {
  en: { new: "Not started", practicing: "Practicing", secure: "Secure" },
  sv: { new: "Inte påbörjad", practicing: "Övar", secure: "Säker" },
};

const T = {
  en: {
    empty: (name: string) => `${name} hasn't played any lessons yet.`,
    secure: (name: string, list: string) => `${name} is secure in ${list}.`,
    practice: (name: string, list: string) => `${name} is still practicing ${list}. Talking about it at home helps!`,
    next: (skill: string) => `Suggested next: ${skill}.`,
    child: "Your child",
    and: "and",
  },
  sv: {
    empty: (name: string) => `${name} har inte spelat några lektioner än.`,
    secure: (name: string, list: string) => `${name} är säker på ${list}.`,
    practice: (name: string, list: string) => `${name} övar fortfarande på ${list}. Prata gärna om det hemma!`,
    next: (skill: string) => `Förslag på nästa steg: ${skill}.`,
    child: "Ditt barn",
    and: "och",
  },
};

export interface ReportRow {
  lesson: LessonId;
  skill: string;
  status: SkillStatus;
  statusLabel: string;
  level: 1 | 2 | 3;
  /** first-try accuracy in percent, null when not started */
  accuracy: number | null;
  attempts: number;
}

export interface ParentReport {
  rows: ReportRow[];
  summary: string[];
  nextLesson: LessonId;
}

const joinList = (xs: string[], and: string) =>
  xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and} ${xs[xs.length - 1]}`;

export function buildParentReport(state: MasteryState, lang: Lang = "en", childName = "", today = isoDate()): ParentReport {
  const t = T[lang];
  const name = childName.trim() || t.child;
  const rows: ReportRow[] = LESSONS.map((l) => {
    const s = state.skills[l.id];
    const status = skillStatus(s);
    const skillKey = l.skillKey.replace("skill.", "");
    return {
      lesson: l.id,
      skill: SKILL_NAMES[lang][skillKey] ?? skillKey,
      status,
      statusLabel: STATUS[lang][status],
      level: s?.level ?? 1,
      accuracy: s && s.attempts > 0 ? Math.round((100 * s.firstTryCorrect) / s.attempts) : null,
      attempts: s?.attempts ?? 0,
    };
  });

  const nextLesson = practiceOrder(state, today)[0];
  const lower = (x: string) => x.toLowerCase();
  const secure = rows.filter((r) => r.status === "secure").map((r) => lower(r.skill));
  const practicing = rows.filter((r) => r.status === "practicing").map((r) => lower(r.skill));

  const summary: string[] = [];
  if (rows.every((r) => r.attempts === 0)) summary.push(t.empty(name));
  else {
    if (secure.length) summary.push(t.secure(name, joinList(secure, t.and)));
    if (practicing.length) summary.push(t.practice(name, joinList(practicing, t.and)));
  }
  summary.push(t.next(rows.find((r) => r.lesson === nextLesson)!.skill));
  return { rows, summary, nextLesson };
}
