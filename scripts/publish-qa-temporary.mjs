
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

if (loginError) throw new Error("No se pudo iniciar sesión como administrador QA.");

const { data, error } = await supabase
  .from("restaurants")
  .update({ status: "published" })
  .eq("id", "87ca49f7-f9b9-482e-b55a-418c9d9bb790")
  .eq("status", "draft")
  .select("id, slug, status");

if (error) throw new Error(`No se pudo publicar: ${error.message}`);

if (data?.length !== 1 || data[0].status !== "published") {
  throw new Error("No se confirmó la publicación del restaurante temporal.");
}

console.log("PASS - Administrador QA publicó el restaurante temporal.");

await supabase.auth.signOut();
