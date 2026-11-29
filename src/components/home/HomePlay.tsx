"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DailyPlays } from "@/components/DailyPlays";
import { PlayIcon } from "@/components/icons";
import { getDailyStatus, type DailyStatus } from "@/lib/plays";

const BUTTON =
  "mt-4 flex h-[76px] w-full items-center justify-center gap-2.5 rounded-[28px] text-3xl font-black";

export function HomePlay() {
  const [status, setStatus] = useState<DailyStatus | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getDailyStatus()
      .then((s) => {
        if (!cancelled) setStatus(s);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const noPlaysLeft = status !== null && status.remaining === 0;

  return (
    <>
      {noPlaysLeft ? (
        <button
          type="button"
          disabled
          className={`${BUTTON} bg-track text-ink`}
        >
          Yarın yine gel
        </button>
      ) : (
        <Link
          href="/oyun"
          className={`${BUTTON} bg-brand text-white focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ink`}
        >
          <PlayIcon />
          Oyna
        </Link>
      )}

      {status && (
        <DailyPlays
          remaining={status.remaining}
          total={status.limit}
          label={
            status.remaining === 0
              ? "Bugünlük hakların bitti"
              : `Bugün ${status.remaining} hakkın var`
          }
        />
      )}
      {!status && !failed && <div className="h-6" aria-busy="true" />}
      {failed && (
        <p className="text-sm font-bold text-muted">Hak bilgisi alınamadı.</p>
      )}
    </>
  );
}