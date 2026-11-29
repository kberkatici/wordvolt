"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { GAME_CONFIG, type Level } from "@/config/game";
import { initialLadder, nextLadder } from "@/lib/ladder";
import { startRound } from "@/lib/plays";
import { calculatePoints, comboMultiplier } from "@/lib/scoring";
import { sounds } from "@/lib/sound";
import { useSound } from "@/hooks/useSound";
import { DailyPlays } from "@/components/DailyPlays";
import { SpeakerIcon, SpeakerOffIcon } from "@/components/icons";
import { GameBoard, type AnswerResult } from "./GameBoard";
import { Lives } from "./Lives";
import { RoundSummary, type Mistake } from "./RoundSummary";

type EndReason = "time" | "lives" | null;
type Phase = "starting" | "playing" | "blocked" | "error";

const LEVEL_NOTE_MS = 1600;

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function CenteredMessage({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-5 text-center">
      {children}
    </main>
  );
}

export function GameScreen() {
  const {
    lives: totalLives,
    durationSeconds,
    lowTimeSeconds,
    warmupQuestions,
  } = GAME_CONFIG.round;

  const { enabled: soundOn, toggle: toggleSound, play } = useSound();

  const [phase, setPhase] = useState<Phase>("starting");
  const [playsLeft, setPlaysLeft] = useState<number | null>(null);
  const [playsTotal, setPlaysTotal] = useState<number>(
    GAME_CONFIG.plays.guestDaily
  );
  const startedRef = useRef(false);

  const [lives, setLives] = useState<number>(totalLives);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [ladder, setLadder] = useState(initialLadder);
  const [levelNote, setLevelNote] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [bestLevel, setBestLevel] = useState<Level | null>(null);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [timeLeft, setTimeLeft] = useState<number>(durationSeconds);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [endReason, setEndReason] = useState<EndReason>(null);
  const ended = endReason !== null;
  const level: Level = GAME_CONFIG.levels[ladder.levelIndex];
  const lowTime = timeLeft <= lowTimeSeconds;
  const comboVisible = combo >= 2;

  // Sunucudan tur başlatma izni ister; izin gelirse sayacı başlatır
  const begin = useCallback(async () => {
    setPhase("starting");
    try {
      const result = await startRound();
      setPlaysTotal(result.limit);
      setPlaysLeft(result.remaining);
      if (!result.allowed) {
        setPhase("blocked");
        return;
      }
      setTimeLeft(durationSeconds);
      setEndAt(Date.now() + durationSeconds * 1000);
      setPhase("playing");
    } catch {
      setPhase("error");
    }
  }, [durationSeconds]);

  // Sayfa açılınca tur bir kez başlatılır (geliştirme modunda çift çalışmaya karşı korumalı)
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void begin();
  }, [begin]);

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

  // Seviye mesajını kısa süre sonra kaldır
  useEffect(() => {
    if (levelNote === null) return;
    const id = setTimeout(() => setLevelNote(null), LEVEL_NOTE_MS);
    return () => clearTimeout(id);
  }, [levelNote]);

  function handleAnswer({
    correct,
    answerMs,
    level: answeredLevel,
    id,
    word,
    tr,
  }: AnswerResult): number {
    // Isınma: ilk sorularda seviye atlanmaz (doğrular yine de sayılır)
    const warmupDone = correctCount + wrongCount >= warmupQuestions;
    const nextState = nextLadder(ladder, correct, warmupDone);
    setLadder(nextState);

    const leveledUp = nextState.levelIndex > ladder.levelIndex;
    const leveledDown = nextState.levelIndex < ladder.levelIndex;
    const newLevel = GAME_CONFIG.levels[nextState.levelIndex];
    if (leveledUp) setLevelNote(`Seviye atladın: ${newLevel}`);
    if (leveledDown) setLevelNote(`Biraz daha kolay: ${newLevel}`);

    if (!correct) {
      setLives((l) => Math.max(0, l - 1));
      setCombo(0);
      setWrongCount((n) => n + 1);
      setMistakes((prev) =>
        prev.some((m) => m.id === id)
          ? prev.map((m) => (m.id === id ? { ...m, learned: false } : m))
          : [...prev, { id, word, tr, learned: false }]
      );
      play(sounds.wrong);
      return 0;
    }

    // Daha önce yanlış yapılmış bir kelimeyi şimdi bildiyse "öğrenildi" say
    setMistakes((prev) =>
      prev.map((m) => (m.id === id ? { ...m, learned: true } : m))
    );

    const streak = combo + 1;
    const points = calculatePoints({ level: answeredLevel, streak, answerMs });
    setCombo(streak);
    setBestCombo((b) => Math.max(b, streak));
    setCorrectCount((n) => n + 1);
    setBestLevel((cur) =>
      cur === null ||
      GAME_CONFIG.levels.indexOf(answeredLevel) >
        GAME_CONFIG.levels.indexOf(cur)
        ? answeredLevel
        : cur
    );
    setScore((s) => s + points);
    play(() => (leveledUp ? sounds.levelUp() : sounds.correct(streak)));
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
    setLadder(initialLadder());
    setLevelNote(null);
    setCorrectCount(0);
    setWrongCount(0);
    setBestCombo(0);
    setBestLevel(null);
    setMistakes([]);
    setEndAt(null);
    setEndReason(null);
    void begin(); // yeni tur = yeni hak harcar
  }

  if (endReason !== null) {
    return (
      <RoundSummary
        reason={endReason}
        score={score}
        correctCount={correctCount}
        wrongCount={wrongCount}
        bestLevel={bestLevel}
        bestCombo={bestCombo}
        mistakes={mistakes}
        playsLeft={playsLeft ?? 0}
        playsTotal={playsTotal}
        onRestart={restart}
      />
    );
  }

  if (phase === "starting") {
    return (
      <CenteredMessage>
        <p role="status" aria-busy="true" className="text-lg font-bold text-body">
          Hazırlanıyor...
        </p>
      </CenteredMessage>
    );
  }

  if (phase === "blocked") {
    return (
      <CenteredMessage>
        <h1 className="text-3xl font-black">Bugünlük harikaydın!</h1>
        <p className="text-base font-semibold text-body">
          Bugünkü haklarını kullandın. Yarın yeniden oynayabilirsin.
        </p>
        <Link
          href="/"
          className="flex h-[60px] w-full items-center justify-center rounded-[20px] bg-brand text-[22px] font-black text-white"
        >
          Ana sayfa
        </Link>
      </CenteredMessage>
    );
  }

  if (phase === "error") {
    return (
      <CenteredMessage>
        <h1 className="text-3xl font-black">Bağlantı sorunu</h1>
        <p className="text-base font-semibold text-body">
          Hak bilgisi alınamadı. İnternet bağlantını kontrol edip tekrar dene.
        </p>
        <button
          type="button"
          onClick={() => void begin()}
          className="h-[60px] w-full rounded-[20px] bg-brand text-[22px] font-black text-white"
        >
          Tekrar dene
        </button>
      </CenteredMessage>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3.5 px-5 py-5">
      <header className="flex h-11 items-center gap-2.5">
        <Lives remaining={lives} total={totalLives} />
        <div
          key={level}
          aria-label={`Seviye ${level}`}
          className="ml-auto rounded-full bg-brand px-3 py-1.5 text-base font-extrabold text-white anim-pop"
        >
          {level}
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

      <div className="flex h-9 items-center justify-center">
        {levelNote ? (
          <p
            aria-hidden="true"
            className="rounded-full bg-ink px-4 py-1.5 text-base font-extrabold text-white anim-pop"
          >
            {levelNote}
          </p>
        ) : (
          <p
            key={combo}
            aria-hidden={!comboVisible}
            className={`rounded-full bg-volt px-4 py-1.5 text-base font-black text-volt-ink anim-pop ${
              comboVisible ? "" : "invisible"
            }`}
          >
            Kombo ×{comboMultiplier(combo)}
          </p>
        )}
      </div>
      <p role="status" className="sr-only">
        {levelNote}
      </p>

      <GameBoard
        level={level}
        onAnswer={handleAnswer}
        onFeedbackDone={handleFeedbackDone}
      />

      <footer className="mt-auto flex h-11 items-center gap-2.5">
        <DailyPlays
          remaining={playsLeft ?? 0}
          total={playsTotal}
          label="Günlük hak"
        />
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