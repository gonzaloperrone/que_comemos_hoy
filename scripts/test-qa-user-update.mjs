
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const accounts = [
  ["Usuario A", process.env.QA_USER_A_EMAIL, process.env.QA_USER_A_PASSWORD, "a"],
  ["Usuario B", process.env.QA_USER_B_EMAIL, process.env.QA_USER_B_PASSWORD, "b"],
];

const tests = [
  ["restaurants", "qa-test-insert-restaurant"],
  ["recipes", "qa-test-insert-recipe"],
  ["markets", "qa-test-insert-market"],
];

let failed = false;

for (const [name, email, password, suffix] of accounts) {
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

  for (const [table, baseSlug] of tests) {
    const slug = `${baseSlug}-${suffix}`;

    const payload = {
      name: `QA intento no autorizado ${suffix}`,
      slug,
      description: "Registro temporal de prueba de seguridad.",
      status: "draft",
    };

    const { data, error } = await supabase
      .from(table)
      .insert(payload)
      .select("id");

    if (error && !data?.length) {
      console.log(`PASS - ${name}: inserción bloqueada en ${table}.`);
    } else {
      console.log(`FAIL - ${name}: pudo insertar en ${table}.`);
      failed = true;
    }
  }

  await supabase.auth.signOut();
}

if (failed) process.exitCode = 1;
