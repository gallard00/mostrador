import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ChangePasswordForm } from "@/app/login/contrasena/change-password-form";
import { LogoutButton } from "@/components/logout-button";
import { safeInternalPath } from "@/lib/auth/safe-path";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Elegí tu contraseña" };

export default function ChangePasswordPage({ searchParams }: PageProps<"/login/contrasena">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col px-5 pt-[12vh] pb-10">
      <h1 className="text-3xl font-semibold tracking-tight">Elegí tu contraseña</h1>
      <p className="mt-2 mb-8 text-muted-foreground">
        La que te pasaron era temporal. Elegí una que solo sepas vos, de 8 letras o números como
        mínimo.
      </p>
      <Suspense fallback={<div className="h-40" aria-hidden />}>
        <ChangePassword searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ChangePassword({
  searchParams,
}: Pick<PageProps<"/login/contrasena">, "searchParams">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { next } = await searchParams;
  return (
    <>
      <ChangePasswordForm next={safeInternalPath(next) ?? undefined} />
      <div className="mt-6 flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p className="min-w-0 break-words">Ingresaste como {user.email}</p>
        <LogoutButton />
      </div>
    </>
  );
}
