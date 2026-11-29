import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const { data: auth, error: authError } =
  await supabase.auth.signInAnonymously();
if (authError) {
  console.log("Anonymous sign-in FAILED:", authError.message);
  process.exit(1);
}
console.log("Anonymous user id:", auth.user.id);

const { data: profile, error: profileError } = await supabase
  .from("profiles")
  .select("*")
  .single();
console.log("Profile:", profile ?? profileError?.message);

const { error: insertError } = await supabase
  .from("play_sessions")
  .insert({ user_id: auth.user.id });
console.log("Direct session insert blocked:", Boolean(insertError));

const { error: planError } = await supabase
  .from("profiles")
  .update({ plan: "premium" })
  .eq("id", auth.user.id);
console.log("Plan change blocked:", Boolean(planError));