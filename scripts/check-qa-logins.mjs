
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key || !url.includes("clvftmundxmfzlrdrqmx")) {
  throw new Error("Configuración incorrecta: se esperaba el proyecto Supabase Dev.");
}

const accounts = [
  ["Usuario A", process.env.QA_USER_A_EMAIL, process.env.QA_USER_A_PASSWORD],
  ["Usuario B", process.env.QA_USER_B_EMAIL, process.env.QA_USER_B_PASSWORD],
  ["Administrador QA", process.env.QA_ADMIN_EMAIL, process.env.QA_ADMIN_PASSWORD],
];

for (const [name, email, password] of accounts) {
  if (!email || !password) {
    console.log(`FAIL - ${name}: faltan credenciales.`);
    process.exitCode = 1;
    continue;
  }

  const supabase = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    console.log(`FAIL - ${name}: no pudo iniciar sesión.`);
    process.exitCode = 1;
  } else {
    console.log(`PASS - ${name}: inicio de sesión correcto.`);
  }

  await supabase.auth.signOut();
}
