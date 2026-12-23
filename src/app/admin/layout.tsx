import { AdminShell } from "@/components/features/admin/AdminShell";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fadmin");
  const { data: role, error } = await supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (error || role?.role !== "admin") redirect("/cuenta?acceso=denegado");
  return <AdminShell>{children}</AdminShell>;
}
