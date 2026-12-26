import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LogoutButton } from "@/components/logout-button";
import { requireUser } from "@/lib/auth/session";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col px-5 pt-[12vh] pb-10">
      <Suspense fallback={<p className="text-muted-foreground">Cargando…</p>}>
        <Home />
      </Suspense>
    </main>
  );
}

// Cuando existan los negocios (paso 4), acá se manda a cada usuario al suyo.
async function Home() {
  const user = await requireUser();
  if (user.isSuperadmin) redirect("/admin");

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Todavía no tenés un negocio</h1>
      <p className="mt-2 mb-6 text-muted-foreground">
        Ingresaste como {user.email}. Avisale a quien te dio el acceso para que te asigne uno.
      </p>
      <LogoutButton />
    </>
  );
}
