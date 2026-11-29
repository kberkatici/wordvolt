import { createClient } from "@/lib/supabase/client";

export type DailyStatus = { used: number; limit: number; remaining: number };

export type StartRoundResult =
  | { allowed: true; sessionId: string; limit: number; remaining: number }
  | { allowed: false; limit: number; remaining: 0 };

// Aynı anda iki kez anonim kullanıcı oluşmasın diye tek bir işlem paylaşılır
let sessionPromise: Promise<void> | null = null;

function ensureSession(): Promise<void> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      if (data.session) return;
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
    })().catch((error) => {
      sessionPromise = null;
      throw error;
    });
  }
  return sessionPromise;
}

export async function getDailyStatus(): Promise<DailyStatus> {
  await ensureSession();
  const { data, error } = await createClient().rpc("get_daily_status");
  if (error) throw error;
  return data as DailyStatus;
}

export async function startRound(): Promise<StartRoundResult> {
  await ensureSession();
  const { data, error } = await createClient().rpc("start_round");
  if (error) throw error;
  if (!data.allowed) {
    return { allowed: false, limit: data.limit, remaining: 0 };
  }
  return {
    allowed: true,
    sessionId: data.session_id,
    limit: data.limit,
    remaining: data.remaining,
  };
}

export async function getIsGuest(): Promise<boolean> {
  await ensureSession();
  const { data } = await createClient().auth.getSession();
  return data.session?.user.is_anonymous ?? true;
}