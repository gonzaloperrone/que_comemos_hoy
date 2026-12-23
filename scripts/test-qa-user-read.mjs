
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const accounts = [
  ["Usuario A", process.env.QA_USER_A_EMAIL, process.env.QA_USER_A_PASSWORD],
  ["Usuario B", process.env.QA_USER_B_EMAIL, process.env.QA_USER_B_PASSWORD],
];

const tests = [
  ["restaurants", "qa-test-restaurante"],
  ["recipes", "qa-test-receta"],
  ["markets", "qa-test-mercado"],
];

let failed = false;

for (const [name, email, password] of accounts) {
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error: loginError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (loginError) {
    console.log(`FAIL - ${name}: no pudo iniciar sesión.`);
    failed = true;
    continue;
  }

  for (const [table, slug] of tests) {
    const { data, error } = await supabase
      .from(table)
      .select("id")
      .eq("slug", slug);

    if (error || data?.length !== 0) {
      console.log(`FAIL - ${name}: acceso inesperado a ${table}.`);
      failed = true;
    } else {
      console.log(`PASS - ${name}: borrador de ${table} no visible.`);
    }
  }

  await supabase.auth.signOut();
}

if (failed) process.exitCode = 1;
