import Image from "next/image";
import Link from "next/link";
import { CheckIcon } from "@/components/icons";
import { GAME_CONFIG } from "@/config/game";

type Props = { limit: number; isGuest: boolean };

export function LimitReached({ limit, isGuest }: Props) {
  const benefits = [
    "İlerlemen kaydedilir",
    "Sıralamada yer alırsın",
    `Günde ${GAME_CONFIG.plays.memberDaily} hak kazanırsın`,
  ];

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center gap-3.5 px-5 py-8 text-center">
      <div className="flex w-full flex-1 flex-col items-center justify-center gap-3.5">
        <Image
          src="/mascot/sparky-badge.png"
          alt="Sparky başparmağını kaldırıyor"
          width={160}
          height={160}
          priority
          className="h-auto w-32"
        />
        <h1 className="text-[30px] font-black leading-tight">
          Bugünlük harikaydın!
        </h1>
        <p className="text-[17px] font-semibold text-body">
          Bugünkü {limit} hakkını da kullandın. Yarın yeniden {limit} hakkın
          olacak.
        </p>

        {isGuest && (
          <section className="w-full rounded-[24px] border-2 border-line-soft bg-white p-5 text-left">
            <h2 className="text-lg font-extrabold">Üye olunca ne kazanırsın?</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {benefits.map((text) => (
                <li key={text} className="flex items-center gap-2.5">
                  <CheckIcon size={22} className="shrink-0 text-correct" /> 
                  <span className="text-[17px] font-bold">{text}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="rounded-full bg-line-soft px-3.5 py-1.5 text-[15px] font-extrabold text-brand">
          Yeni oyunlar ve dersler yakında!
        </p>
      </div>

      <div className="flex w-full flex-col gap-3.5">
        {isGuest && (
          <>
            <Link
              href="/kayit"
              className="flex h-16 w-full items-center justify-center rounded-[20px] bg-brand text-[22px] font-black text-white"
            >
              Üye ol
            </Link>
            <p className="-mt-1.5 text-sm font-semibold text-muted">
              Üyelik için e-posta gerekir.
            </p>
          </>
        )}
        <Link
          href="/"
          className="flex h-14 w-full items-center justify-center rounded-[20px] border-2 border-line bg-white text-xl font-extrabold text-ink"
        >
          {isGuest ? "Yarın yine gel" : "Ana sayfa"}
        </Link>
      </div>
    </main>
  );
}