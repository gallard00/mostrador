import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "@/app/login/login-form";
import { safeInternalPath } from "@/lib/auth/safe-path";

export const metadata: Metadata = { title: "Ingresar" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col px-5 pt-[12vh] pb-10">
      <h1 className="text-3xl font-semibold tracking-tight">Mostrador</h1>
      <p className="mt-2 mb-8 text-muted-foreground">Ingresá para abrir tu negocio.</p>
      {/* searchParams se conoce recién en el request. Mientras tanto va un hueco y no
          el formulario: al reemplazarlo se perdería lo que el usuario ya escribió. */}
      <Suspense fallback={<div className="h-60" aria-hidden />}>
        <LoginFormWithNext searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-sm text-muted-foreground">
        ¿Te olvidaste la contraseña? Escribile a quien te dio el acceso y te pasa una nueva.
      </p>
    </main>
  );
}

async function LoginFormWithNext({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  return <LoginForm next={safeInternalPath(next) ?? undefined} />;
}
