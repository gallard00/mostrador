import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { describeDifference } from "@/app/[slug]/(privado)/caja/difference";
import { manifest } from "@/app/[slug]/(privado)/caja/manifest";
import { LIST_LIMIT, listClosedSessions } from "@/app/[slug]/(privado)/caja/queries";
import { BackLink } from "@/components/back-link";
import { formatDateTime } from "@/lib/dates";
import { requireModule } from "@/lib/organizations/membership";

export default async function PastSessionsPage({ params }: PageProps<"/[slug]/caja/cierres">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const sessions = await listClosedSessions(organization.id);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/caja`}>Caja</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Cierres</h1>
      {sessions.length === 0 ? (
        <p className="text-muted-foreground">Cuando cierres la caja vas a ver el resumen acá.</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-lg border bg-card">
          {sessions.map(({ id, opened_at, difference }) => (
            <li key={id}>
              <Link
                href={`/${slug}/caja/cierres/${id}`}
                className="flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{formatDateTime(opened_at)}</p>
                  <p className="text-sm text-muted-foreground">
                    {describeDifference(difference ?? 0)}
                  </p>
                </div>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {sessions.length === LIST_LIMIT && (
        <p className="mt-3 text-sm text-muted-foreground">Mostramos los últimos {LIST_LIMIT}.</p>
      )}
    </div>
  );
}
