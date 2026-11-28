import { GAME_CONFIG, type Level } from "@/config/game";
import { QUESTIONS } from "./questions";
import type { Question } from "@/types/question";

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickQuestion(
  level: Level,
  seen: ReadonlySet<string>,
  excludeId?: string
): Question {
  const levels = GAME_CONFIG.levels;
  const start = levels.indexOf(level);

  // Önce istenen seviye, yoksa en yakın seviyeler
  const order = [...levels].sort(
    (a, b) =>
      Math.abs(levels.indexOf(a) - start) - Math.abs(levels.indexOf(b) - start)
  );

  for (const lvl of order) {
    const pool = QUESTIONS.filter((q) => q.level === lvl && q.id !== excludeId);
    const unseen = pool.filter((q) => !seen.has(q.id));
    const candidates = unseen.length > 0 ? unseen : pool;
    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
  }
  return QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
}

export function buildOptions(question: Question): string[] {
  return shuffle([question.word, ...question.distractors]);
}