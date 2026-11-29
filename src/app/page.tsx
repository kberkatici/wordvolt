import Image from "next/image";
import Link from "next/link";
import { HomePlay } from "@/components/home/HomePlay";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center px-5 py-8 text-center">
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <Image
          src="/mascot/sparky-happy.png"
          alt="Sparky, şimşek kuyruklu sincap"
          width={200}
          height={200}
          priority
          className="h-auto w-48"
        />
        <h1 className="text-5xl font-black text-brand">WordVolt</h1>
        <p className="text-lg font-semibold text-body">
          Kelimeleri yakala, seviyeni yükselt!
        </p>
        <HomePlay />
      </div>
      <Link
        href="/giris"
        className="text-base font-bold text-brand underline underline-offset-4"
      >
        Zaten üye misin? Giriş yap
      </Link>
    </main>
  );
}