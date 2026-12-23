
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

  const { data: login, error: loginError } =
    await supabase.auth.signInWithPassword({ email, password });

  if (loginError || !login.user) {
    console.log(`FAIL - ${name}: no pudo iniciar sesión.`);
    failed = true;
    continue;
  }

  const { data, error } = await supabase
    .from("user_roles")
    .select("user_id, role");

  if (error || !data || data.length !== 1 || data[0].user_id !== login.user.id || data[0].role !== "user") {
    console.log(`FAIL - ${name}: lectura de roles inesperada.`);
    failed = true;
  } else {
    console.log(`PASS - ${name}: solo puede consultar su propio rol.`);
  }

  await supabase.auth.signOut();
}

if (failed) process.exitCode = 1;
