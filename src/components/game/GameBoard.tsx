"use client";

import { useEffect, useRef, useState } from "react";
import { GAME_CONFIG, type Level } from "@/config/game";
import type { Question } from "@/types/question";
import { buildOptions, pickQuestion } from "@/lib/game";
import { CheckIcon, CloseIcon } from "../icons";
import { OptionButton } from "./OptionButton";

type Round = { question: Question; options: string[]; isRepeat: boolean };
type QueueItem = { question: Question; dueAt: number };

export type AnswerResult = {
  correct: boolean;
  answerMs: number;
  level: Level;
  id: string;
  word: string;
  tr: string;
};

type Props = {
  level: Level; // merdivenin şu anki seviyesi
  onAnswer: (result: AnswerResult) => number; // kazanılan puanı döndürür
  onFeedbackDone: () => void;
};

type NextRoundInput = {
  level: Level;
  seen: Set<string>;
  queue: QueueItem[];
  answered: number;
  excludeId?: string;
};

// Önce zamanı gelmiş bir tekrar var mı bakar, yoksa seviyeye uygun yeni soru seçer
function nextRound({
  level,
  seen,
  queue,
  answered,
  excludeId,
}: NextRoundInput): Round {
  const dueIndex = queue.findIndex((item) => answered >= item.dueAt);
  if (dueIndex !== -1) {
    const [item] = queue.splice(dueIndex, 1);
    return {
      question: item.question,
      options: buildOptions(item.question),
      isRepeat: true,
    };
  }
  const question = pickQuestion(level, seen, excludeId);
  seen.add(question.id);
  return { question, options: buildOptions(question), isRepeat: false };
}

export function GameBoard({ level, onAnswer, onFeedbackDone }: Props) {
  const [round, setRound] = useState<Round | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [earned, setEarned] = useState(0);

  const shownAt = useRef(0);
  const seenRef = useRef<Set<string>>(new Set());
  const queueRef = useRef<QueueItem[]>([]);
  const answeredRef = useRef(0);

  // Zamanlayıcı çalışırken en güncel değerleri okumak için
  const doneRef = useRef(onFeedbackDone);
  const levelRef = useRef(level);
  useEffect(() => {
    doneRef.current = onFeedbackDone;
    levelRef.current = level;
  });

  useEffect(() => {
    setRound(
      nextRound({
        level: levelRef.current,
        seen: seenRef.current,
        queue: queueRef.current,
        answered: answeredRef.current,
      })
    );
  }, []);

  // Yeni soru ekrana gelince süre ölçümünü başlat
  useEffect(() => {
    shownAt.current = Date.now();
  }, [round]);

  useEffect(() => {
    if (picked === null || !round) return;
    const delay =
      picked === round.question.word
        ? GAME_CONFIG.round.feedbackCorrectMs
        : GAME_CONFIG.round.feedbackWrongMs;
    const id = setTimeout(() => {
      doneRef.current();
      setRound(
        nextRound({
          level: levelRef.current,
          seen: seenRef.current,
          queue: queueRef.current,
          answered: answeredRef.current,
          excludeId: round.question.id,
        })
      );
      setPicked(null);
    }, delay);
    return () => clearTimeout(id);
  }, [picked, round]);

  if (!round) return <div className="min-h-[520px]" aria-busy="true" />;

  const { question, options } = round;
  const answered = picked !== null;
  const isCorrect = picked === question.word;

  function stateOf(option: string) {
    if (!answered) return "idle";
    if (option === question.word) return "correct";
    if (option === picked) return "wrong";
    return "idle";
  }

  function handlePick(option: string) {
    if (answered) return;
    const correct = option === question.word;

    answeredRef.current += 1;
    if (!correct) {
      // Yanlış soru, birkaç soru sonra tekrar sorulmak üzere kuyruğa girer
      queueRef.current.push({
        question,
        dueAt: answeredRef.current + GAME_CONFIG.round.repeatAfterQuestions,
      });
    }

    const points = onAnswer({
      correct,
      answerMs: Date.now() - shownAt.current,
      level: question.level,
      id: question.id,
      word: question.word,
      tr: question.tr,
    });
    setEarned(points);
    setPicked(option);
  }

  return (
    <>
      <section className="flex flex-col items-center gap-1 rounded-[28px] border-2 border-line-soft bg-white p-5">
        <p
          className={`text-base font-bold ${
            round.isRepeat ? "text-brand" : "text-body"
          }`}
        >
          {round.isRepeat ? "Bir daha deneyelim!" : "İngilizcesi hangisi?"}
        </p>
        {question.media.emoji && (
          <p aria-hidden="true" className="text-[96px] leading-[1.1]">
            {question.media.emoji}
          </p>
        )}
        <p className="text-[44px] font-black leading-[1.1]">{question.tr}</p>
      </section>

      <p
        role="status"
        className={`flex h-6 items-center justify-center gap-1.5 text-[17px] font-extrabold ${
          isCorrect ? "text-correct" : "text-wrong"
        }`}
      >
        {answered && isCorrect && (
          <>
            <CheckIcon />
            Doğru! +{earned.toLocaleString("tr-TR")} puan
          </>
        )}
        {answered && !isCorrect && (
          <>
            <CloseIcon />
            Doğrusu: {question.word}
          </>
        )}
      </p>

      <div className="flex flex-col gap-2.5">
        {options.map((option) => (
          <OptionButton
            key={option}
            word={option}
            state={stateOf(option)}
            disabled={answered}
            onClick={() => handlePick(option)}
          />
        ))}
      </div>
    </>
  );
}