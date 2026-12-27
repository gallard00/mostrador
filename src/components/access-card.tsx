import { ShareMessage } from "@/components/share-message";
import { buildAccessMessage, type AccountAccess } from "@/lib/organizations/access";

/** Link y credenciales para mandarle a quien va a entrar. */
export function AccessCard({ access }: { access: AccountAccess }) {
  return (
    <section className="grid gap-4 rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">
        Mandale estos datos ahora: la contraseña no se vuelve a mostrar.
      </p>
      <ShareMessage message={buildAccessMessage(access)} />
    </section>
  );
}
