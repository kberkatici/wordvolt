import { GAME_CONFIG } from "@/config/game";

export type LadderState = {
  levelIndex: number; // 0 = A1, 1 = A2, 2 = B1
  correctRun: number; // seviyede arka arkaya doğru sayısı
  wrongRun: number; // seviyede arka arkaya yanlış sayısı
};

export function initialLadder(): LadderState {
  return { levelIndex: 0, correctRun: 0, wrongRun: 0 };
}

/**
 * allowLevelUp = false iken (ısınma sırasında) seviye atlanmaz,
 * ama art arda doğru sayısı birikmeye devam eder.
 */
export function nextLadder(
  state: LadderState,
  correct: boolean,
  allowLevelUp = true
): LadderState {
  const { levelUpAfterCorrect, levelDownAfterWrong } = GAME_CONFIG.difficulty;
  const maxIndex = GAME_CONFIG.levels.length - 1;

  if (correct) {
    const run = state.correctRun + 1;
    if (run >= levelUpAfterCorrect && allowLevelUp) {
      return {
        levelIndex: Math.min(state.levelIndex + 1, maxIndex),
        correctRun: 0,
        wrongRun: 0,
      };
    }
    return { ...state, correctRun: run, wrongRun: 0 };
  }

  const run = state.wrongRun + 1;
  if (run >= levelDownAfterWrong) {
    return {
      levelIndex: Math.max(state.levelIndex - 1, 0),
      correctRun: 0,
      wrongRun: 0,
    };
  }
  return { ...state, wrongRun: run, correctRun: 0 };
}