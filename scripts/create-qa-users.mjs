
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;

if (!url || !secret) {
  throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY.");
}

if (!url.includes("clvftmundxmfzlrdrqmx")) {
  throw new Error("Cancelado: el proyecto no es que_comemos_hoy_dev.");
}

const supabase = createClient(url, secret, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const users = [
  {
    email: "qa.user.a@gmail.com",
    first_name: "QA",
    last_name: "Usuario A",
  },
  {
    email: "qa.user.b@gmail.com",
    first_name: "QA",
    last_name: "Usuario B",
  },
  {
    email: "qa.admin@gmail.com",
    first_name: "QA",
    last_name: "Administrador",
  },
];

for (const user of users) {
  const password = randomBytes(24).toString("hex");

  const { data, error } = await supabase.auth.admin.createUser({
    email: user.email,
    password,
    email_confirm: true,
    user_metadata: {
      first_name: user.first_name,
      last_name: user.last_name,
    },
  });

  if (error) {
    console.error(`Error creando ${user.email}:`, error.message);
    process.exitCode = 1;
    break;
  }

  console.log("\nCuenta creada correctamente:");
  console.log("Email:", data.user.email);
  console.log("Contraseña temporal:", password);
  console.log("ID:", data.user.id);
}

if (!process.exitCode) {
  console.log("\nProceso finalizado.");
}
