
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const restaurantId = "87ca49f7-f9b9-482e-b55a-418c9d9bb790";

const { error: loginError } = await supabase.auth.signInWithPassword({
  email: process.env.QA_USER_B_EMAIL,
  password: process.env.QA_USER_B_PASSWORD,
});

if (loginError) throw new Error("No se pudo iniciar sesión como Usuario B.");

const { data, error } = await supabase
  .from("favorites")
  .delete()
  .eq("restaurant_id", restaurantId)
  .select("id");

if (error) {
  console.log("PASS - Usuario B no puede eliminar el favorito ajeno.");
} else if (data?.length === 0) {
  console.log("PASS - Usuario B no pudo eliminar el favorito ajeno.");
} else {
  console.log("FAIL - Usuario B eliminó un favorito ajeno.");
  process.exitCode = 1;
}

await supabase.auth.signOut();
