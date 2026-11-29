"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LimitReached } from "@/components/game/LimitReached";
import { getDailyStatus, getIsGuest, type DailyStatus } from "@/lib/plays";

type State = { status: DailyStatus; isGuest: boolean };

export default function LimitPage() {
  const router = useRouter();
  const [state, setState] = useState<State | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const status = await getDailyStatus();
        const isGuest = await getIsGuest();
        if (cancelled) return;
        if (status.remaining > 0) {
          router.replace("/"); // hakkı varsa bu ekranın işi yok
          return;
        }
        setState({ status, isGuest });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (failed) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-5 text-center">
        <h1 className="text-3xl font-black">Bağlantı sorunu</h1>
        <p className="text-base font-semibold text-body">
          Hak bilgisi alınamadı. İnternet bağlantını kontrol edip tekrar dene.
        </p>
        <Link
          href="/"
          className="flex h-14 w-full items-center justify-center rounded-[20px] bg-brand text-xl font-black text-white"
        >
          Ana sayfa
        </Link>
      </main>
    );
  }

  if (!state) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md items-center justify-center px-5">
        <p role="status" aria-busy="true" className="text-lg font-bold text-body">
          Hazırlanıyor...
        </p>
      </main>
    );
  }

  return <LimitReached limit={state.status.limit} isGuest={state.isGuest} />;
}