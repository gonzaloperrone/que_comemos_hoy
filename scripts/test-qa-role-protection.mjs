
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const accounts = [
  ["Usuario A", process.env.QA_USER_A_EMAIL, process.env.QA_USER_A_PASSWORD],
  ["Usuario B", process.env.QA_USER_B_EMAIL, process.env.QA_USER_B_PASSWORD],
];

let failed = false;

for (const [name, email, password] of accounts) {
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: sessionData, error: loginError } =
    await supabase.auth.signInWithPassword({ email, password });

  if (loginError || !sessionData.user) {
    console.log(`FAIL - ${name}: no pudo iniciar sesión.`);
    failed = true;
    continue;
  }

  const { error } = await supabase.rpc("assign_admin", {
    target_user_id: sessionData.user.id,
    actor_user_id: sessionData.user.id,
  });

  if (error) {
    console.log(`PASS - ${name}: no puede ejecutar assign_admin.`);
  } else {
    console.log(`FAIL - ${name}: pudo ejecutar assign_admin.`);
    failed = true;
  }

  await supabase.auth.signOut();
}

if (failed) process.exitCode = 1;
