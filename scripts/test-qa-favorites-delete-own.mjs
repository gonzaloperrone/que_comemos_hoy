
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const restaurantId = "87ca49f7-f9b9-482e-b55a-418c9d9bb790";

const { error: loginError } = await supabase.auth.signInWithPassword({
  email: process.env.QA_USER_A_EMAIL,
  password: process.env.QA_USER_A_PASSWORD,
});

if (loginError) throw new Error("No se pudo iniciar sesión como Usuario A.");

const { data, error } = await supabase
  .from("favorites")
  .delete()
  .eq("restaurant_id", restaurantId)
  .select("id");

if (error) throw new Error(error.message);

if (data?.length === 1) {
  console.log("PASS - Usuario A puede eliminar su propio favorito.");
} else {
  console.log("FAIL - No se pudo confirmar la eliminación del favorito.");
  process.exitCode = 1;
}

await supabase.auth.signOut();
