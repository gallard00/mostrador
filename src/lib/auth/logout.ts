"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export async function logout() {
  const supabase = await createClient();
  // "local" cierra solo este dispositivo, no el resto de los celulares del usuario.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
