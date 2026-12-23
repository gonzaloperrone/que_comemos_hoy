
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const { error: loginError } = await supabase.auth.signInWithPassword({
  email: process.env.QA_ADMIN_EMAIL,
  password: process.env.QA_ADMIN_PASSWORD,
});

if (loginError) throw new Error("No se pudo iniciar sesión como administrador.");

const tests = [
  ["restaurants", "qa-test-restaurante"],
  ["recipes", "qa-test-receta"],
  ["markets", "qa-test-mercado"],
];

let failed = false;

for (const [table, slug] of tests) {
  const { data, error } = await supabase
    .from(table)
    .select("id, status")
    .eq("slug", slug);

  if (error || data?.length !== 1 || data[0].status !== "draft") {
    console.log(`FAIL - Administrador: no pudo ver el borrador de ${table}.`);
    failed = true;
  } else {
    console.log(`PASS - Administrador: puede ver el borrador de ${table}.`);
  }
}

await supabase.auth.signOut();

if (failed) process.exitCode = 1;
