import { requireSuperadmin } from "@/lib/auth/session";

export default async function AdminPage() {
  await requireSuperadmin();

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Negocios</h1>
      <p className="mt-2 text-muted-foreground">Todavía no hay negocios cargados.</p>
    </>
  );
}
