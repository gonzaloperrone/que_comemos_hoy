
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;

if (!url?.includes("clvftmundxmfzlrdrqmx") || !secret) {
  throw new Error("Falta configuración o el proyecto no es Dev.");
}

const admin = createClient(url, secret, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const accounts = [
  [process.env.QA_USER_A_EMAIL, process.env.QA_USER_A_PASSWORD],
  [process.env.QA_USER_B_EMAIL, process.env.QA_USER_B_PASSWORD],
  [process.env.QA_ADMIN_EMAIL, process.env.QA_ADMIN_PASSWORD],
];

for (const [email, password] of accounts) {
  if (!email || !password) {
    throw new Error("Faltan credenciales QA.");
  }

  const { data, error: listError } =
    await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });

  if (listError) throw listError;

  const user = data.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );

  if (!user) throw new Error(`No se encontró una cuenta QA: ${email}`);

  const { error } = await admin.auth.admin.updateUserById(user.id, {
    password,
  });

  if (error) throw new Error(`No se pudo actualizar una cuenta QA: ${error.message}`);

  console.log(`PASS - Contraseña asignada a ${email}`);
}

console.log("Proceso terminado.");
