
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const tests = [
  ["restaurants", "qa-test-restaurante"],
  ["recipes", "qa-test-receta"],
  ["markets", "qa-test-mercado"],
];

let failed = false;

for (const [table, slug] of tests) {
  const { data, error } = await supabase
    .from(table)
    .select("id")
    .eq("slug", slug);

  if (error || data?.length !== 0) {
    console.log(`FAIL - ${table}: el visitante pudo acceder o hubo un error.`);
    failed = true;
  } else {
    console.log(`PASS - ${table}: borrador no visible para visitante.`);
  }
}

if (failed) process.exitCode = 1;
