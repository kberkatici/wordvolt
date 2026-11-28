"use client";

import { useState } from "react";
import { DailyPlays } from "@/components/DailyPlays";
import { CheckIcon } from "@/components/icons";
import type { Level } from "@/config/game";

export type Mistake = {
  id: string;
  word: string;
  tr: string;
  learned: boolean; // tekrarda doğru bilindi mi
};

type Props = {
  reason: "time" | "lives";
  score: number;
  correctCount: number;
  wrongCount: number;
  bestLevel: Level | null;
  bestCombo: number;
  mistakes: Mistake[];
  playsLeft: number;
  playsTotal: number;
  onRestart: () => void;
};

const MAX_LISTED = 6;

export function RoundSummary({
  reason,
  score,
  correctCount,
  wrongCount,
  bestLevel,
  bestCombo,
  mistakes,
  playsLeft,
  playsTotal,
  onRestart,
}: Props) {
  const [shareNote, setShareNote] = useState("");
  const scoreText = score.toLocaleString("tr-TR");

  // Bilinmeyenler üstte, tekrarda düzeltilenler altta
  const pending = mistakes.filter((m) => !m.learned);
  const fixed = mistakes.filter((m) => m.learned);
  const ordered = [...pending, ...fixed];

  async function handleShare() {
    const text = `WordVolt'ta ${scoreText} puan yaptım! Sen de dene:`;
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: "WordVolt", text, url });
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareNote("Bağlantı kopyalandı!");
      }
    } catch {
      // Paylaşım iptal edilirse bir şey yapmıyoruz
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3.5 px-5 py-6">
      <div className="text-center">
        <h1 className="text-[32px] font-black">Tur bitti!</h1>
        <p className="text-base font-semibold text-body">
          {reason === "time" ? "Süre doldu." : "Canların bitti."}
        </p>
      </div>

      <section className="flex flex-col items-center gap-1.5 rounded-[28px] border-2 border-line-soft bg-white p-6">
        <p className="text-base font-bold text-body">Skorun</p>
        <p className="text-[56px] font-black leading-none text-brand tabular-nums">
          {scoreText}
        </p>
        <div className="mt-1 flex flex-wrap justify-center gap-2">
          {bestLevel && (
            <p className="rounded-full bg-line-soft px-3.5 py-1.5 text-[15px] font-extrabold text-brand">
              En yüksek seviye: {bestLevel}
            </p>
          )}
          {bestCombo >= 2 && (
            <p className="rounded-full bg-volt px-3.5 py-1.5 text-[15px] font-black text-volt-ink">
              Kombo ×{bestCombo}
            </p>
          )}
        </div>
      </section>

      <div className="flex gap-2.5">
        <div className="flex flex-1 flex-col items-center rounded-[20px] border-2 border-line-soft bg-white p-3.5">
          <p className="text-[28px] font-black text-correct">{correctCount}</p>
          <p className="text-sm font-bold text-body">Doğru</p>
        </div>
        <div className="flex flex-1 flex-col items-center rounded-[20px] border-2 border-line-soft bg-white p-3.5">
          <p className="text-[28px] font-black text-wrong">{wrongCount}</p>
          <p className="text-sm font-bold text-body">Yanlış</p>
        </div>
      </div>

      <section className="rounded-[24px] border-2 border-line-soft bg-white p-[18px]">
        <h2 className="text-lg font-extrabold">Tekrar edelim</h2>
        {fixed.length > 0 && (
          <p className="mt-0.5 text-sm font-bold text-correct">
            Tekrarda düzelttiklerin: {fixed.length} / {mistakes.length}
          </p>
        )}
        {mistakes.length === 0 ? (
          <p className="mt-2.5 text-base font-semibold text-body">
            Hiç yanlışın yok, harikasın!
          </p>
        ) : (
          <ul className="mt-2.5 flex flex-col gap-2.5">
            {ordered.slice(0, MAX_LISTED).map((m) => (
              <li key={m.id} className="flex items-center gap-2">
                <span className="text-lg font-extrabold">{m.word}</span>
                {m.learned && (
                  <span className="flex items-center gap-1 text-sm font-bold text-correct">
                    <CheckIcon size={16} />
                    Öğrendin
                  </span>
                )}
                <span className="ml-auto text-base font-semibold text-body">
                  {m.tr}
                </span>
              </li>
            ))}
            {ordered.length > MAX_LISTED && (
              <li className="text-sm font-bold text-muted">
                +{ordered.length - MAX_LISTED} kelime daha
              </li>
            )}
          </ul>
        )}
      </section>

      <div className="flex justify-center">
        <DailyPlays
          remaining={playsLeft}
          total={playsTotal}
          label={`Bugün ${playsLeft} hakkın kaldı`}
        />
      </div>

      <div className="mt-auto flex flex-col gap-3.5 pt-2">
        <button
          type="button"
          onClick={onRestart}
          className="h-[60px] w-full rounded-[20px] bg-brand text-[22px] font-black text-white"
        >
          Tekrar oyna
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="h-[56px] w-full rounded-[20px] border-2 border-line bg-white text-xl font-extrabold text-ink"
        >
          Skor kartını paylaş
        </button>
        <p
          role="status"
          className="min-h-5 text-center text-sm font-bold text-correct"
        >
          {shareNote}
        </p>
      </div>
    </main>
  );
}