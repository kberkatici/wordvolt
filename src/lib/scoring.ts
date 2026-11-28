import { GAME_CONFIG, type Level } from "@/config/game";

export function comboMultiplier(streak: number): number {
  return Math.min(Math.max(streak, 1), GAME_CONFIG.score.maxCombo);
}

type PointsInput = {
  level: Level;
  streak: number; // bu cevap dahil, arka arkaya doğru sayısı
  answerMs: number; // soru görününce geçen süre
};

export function calculatePoints({ level, streak, answerMs }: PointsInput): number {
  const { basePoints, fastAnswerSeconds, fastAnswerBonus } = GAME_CONFIG.score;
  const levelMultiplier = GAME_CONFIG.levelMultiplier[level];
  const speedBonus = answerMs <= fastAnswerSeconds * 1000 ? fastAnswerBonus : 1;
  return Math.round(
    basePoints * levelMultiplier * comboMultiplier(streak) * speedBonus
  );
}