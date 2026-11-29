import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const { error: authError } = await supabase.auth.signInAnonymously();
if (authError) {
  console.log("Anonymous sign-in FAILED:", authError.message);
  process.exit(1);
}

const before = await supabase.rpc("get_daily_status");
console.log("Status before:", JSON.stringify(before.data ?? before.error?.message));

for (let i = 1; i <= 4; i++) {
  const { data, error } = await supabase.rpc("start_round");
  console.log("start_round #" + i + ":", error ? error.message : JSON.stringify(data));
}

const after = await supabase.rpc("get_daily_status");
console.log("Status after:", JSON.stringify(after.data ?? after.error?.message));