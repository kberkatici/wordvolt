"use client";

import { useEffect, useState } from "react";
import { GAME_CONFIG } from "@/config/game";
import { calculatePoints, comboMultiplier } from "@/lib/scoring";
import { sounds } from "@/lib/sound";
import { useSound } from "@/hooks/useSound";
import { DailyPlays } from "@/components/DailyPlays";
import { SpeakerIcon, SpeakerOffIcon } from "@/components/icons";
import { GameBoard, type AnswerResult } from "./GameBoard";
import { Lives } from "./Lives";

type EndReason = "time" | "lives" | null;

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function GameScreen() {
  const {
    lives: totalLives,
    durationSeconds,
    lowTimeSeconds,
  } = GAME_CONFIG.round;

  const { enabled: soundOn, toggle: toggleSound, play } = useSound();

  const [lives, setLives] = useState<number>(totalLives);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(durationSeconds);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [endReason, setEndReason] = useState<EndReason>(null);
  const ended = endReason !== null;
  const lowTime = timeLeft <= lowTimeSeconds;
  const comboVisible = combo >= 2;

  useEffect(() => {
    setEndAt(Date.now() + durationSeconds * 1000);
  }, [durationSeconds]);

  useEffect(() => {
    if (endAt === null || ended) return;
    const id = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) {
        setEndReason("time");
        play(sounds.end);
      }
    }, 250);
    return () => clearInterval(id);
  }, [endAt, ended, play]);

  function handleAnswer({ correct, answerMs, level }: AnswerResult): number {
    if (!correct) {
      setLives((l) => Math.max(0, l - 1));
      setCombo(0);
      play(sounds.wrong);
      return 0;
    }
    const streak = combo + 1;
    const points = calculatePoints({ level, streak, answerMs });
    setCombo(streak);
    setScore((s) => s + points);
    play(() => sounds.correct(streak));
    return points;
  }

  function handleFeedbackDone() {
    if (lives <= 0) {
      setEndReason("lives");
      play(sounds.end);
    }
  }

  function restart() {
    setLives(totalLives);
    setScore(0);
    setCombo(0);
    setTimeLeft(durationSeconds);
    setEndAt(Date.now() + durationSeconds * 1000);
    setEndReason(null);
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3.5 px-5 py-5">
      <header className="flex h-11 items-center gap-2.5">
        <Lives remaining={lives} total={totalLives} />
        <div className="ml-auto rounded-full bg-brand px-3 py-1.5 text-base font-extrabold text-white">
          A2
        </div>
        <p className="min-w-[70px] text-right text-[26px] font-black tabular-nums">
          {score.toLocaleString("tr-TR")}
        </p>
      </header>

      <div className="flex items-center gap-2.5">
        <div
          role="progressbar"
          aria-label="Kalan süre"
          aria-valuemin={0}
          aria-valuemax={durationSeconds}
          aria-valuenow={timeLeft}
          className="h-3.5 flex-1 overflow-hidden rounded-full bg-track"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${
              lowTime ? "bg-wrong" : "bg-brand"
            }`}
            style={{ width: `${(timeLeft / durationSeconds) * 100}%` }}
          />
        </div>
        <p
          className={`min-w-[44px] text-right text-base font-extrabold tabular-nums ${
            lowTime ? "text-wrong" : "text-ink"
          }`}
        >
          {formatTime(timeLeft)}
        </p>
      </div>

      <div className="flex justify-center">
        <p
          key={combo}
          aria-hidden={!comboVisible}
          className={`rounded-full bg-volt px-4 py-1.5 text-base font-black text-volt-ink anim-pop ${
            comboVisible ? "" : "invisible"
          }`}
        >
          Kombo ×{comboMultiplier(combo)}
        </p>
      </div>

      {ended ? (
        <section className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="text-3xl font-black">
            {endReason === "time" ? "Süre doldu!" : "Canların bitti!"}
          </p>
          <p className="text-base font-bold text-body">Skorun</p>
          <p className="text-5xl font-black text-brand tabular-nums">
            {score.toLocaleString("tr-TR")}
          </p>
          <p className="text-base font-semibold text-body">
            Geçici ekran: asıl tur sonu ekranı Gün 21&apos;de gelecek.
          </p>
          <button
            type="button"
            onClick={restart}
            className="h-[60px] w-full rounded-[20px] bg-brand text-[22px] font-black text-white"
          >
            Tekrar oyna
          </button>
        </section>
      ) : (
        <GameBoard onAnswer={handleAnswer} onFeedbackDone={handleFeedbackDone} />
      )}

      <footer className="mt-auto flex h-11 items-center gap-2.5">
        <DailyPlays remaining={2} total={3} label="Günlük hak" />
        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundOn ? "Sesi kapat" : "Sesi aç"}
          className="ml-auto flex h-11 w-11 items-center justify-center rounded-full border-2 border-line bg-white text-ink"
        >
          {soundOn ? <SpeakerIcon /> : <SpeakerOffIcon />}
        </button>
      </footer>
    </main>
  );
}