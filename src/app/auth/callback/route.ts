import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/cuenta";
  return value;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"));
  const destination = new URL(next, url.origin);

  if (!code) {
    destination.pathname = "/login";
    destination.searchParams.set("error", "confirmation");
    return NextResponse.redirect(destination);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    destination.pathname = "/login";
    destination.search = "";
    destination.searchParams.set("error", "confirmation");
    return NextResponse.redirect(destination);
  }
  return NextResponse.redirect(destination);
}
