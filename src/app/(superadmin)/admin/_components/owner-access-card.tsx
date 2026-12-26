import { ShareMessage } from "@/components/share-message";
import { buildAccessMessage, type OwnerAccess } from "@/lib/organizations/access";

/** Link y credenciales para mandarle al dueño. */
export function OwnerAccessCard({ access }: { access: OwnerAccess }) {
  return (
    <section className="grid gap-4 rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">
        Mandale estos datos al dueño ahora: la contraseña no se vuelve a mostrar.
      </p>
      <ShareMessage message={buildAccessMessage(access)} />
    </section>
  );
}
