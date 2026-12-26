import type { Metadata } from "next";
import { Suspense } from "react";

import { LogoutButton } from "@/components/logout-button";
import { requireSuperadmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Administración" };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<p className="p-5 text-muted-foreground">Cargando…</p>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const user = await requireSuperadmin();

  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-5 py-3">
          <div className="min-w-0">
            <p className="font-semibold">Mostrador</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">{children}</main>
    </>
  );
}
