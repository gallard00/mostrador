import { Plus } from "lucide-react";
import Link from "next/link";

import { describeBalance } from "@/app/[slug]/(privado)/fiado/balance";
import { manifest } from "@/app/[slug]/(privado)/fiado/manifest";
import { getCreditTotal, listBalances } from "@/app/[slug]/(privado)/fiado/queries";
import { SearchableList } from "@/components/searchable-list";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { requireModule } from "@/lib/organizations/membership";
import { cn } from "@/lib/utils";

export default async function FiadoPage({ params }: PageProps<"/[slug]/fiado">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const [total, accounts] = await Promise.all([
    getCreditTotal(organization.id),
    listBalances(organization.id),
  ]);
  const basePath = `/${slug}/fiado`;

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{manifest.name}</h1>
        <Button asChild>
          <Link href={`${basePath}/nuevo`}>
            <Plus />
            Anotar
          </Link>
        </Button>
      </div>
      {accounts.length === 0 ? (
        <p className="text-muted-foreground">
          Todavía no le fiaste a nadie. Cuando lo hagas, acá ves cuánto te debe cada uno.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">Te deben</p>
          <p className="mb-5 text-3xl font-semibold tracking-tight tabular-nums">
            {formatMoney(total)}
          </p>
          <SearchableList
            rows={accounts.map(({ customer_id, name, balance }) => ({
              id: customer_id,
              href: `${basePath}/${customer_id}`,
              title: name,
              aside: (
                <span
                  className={cn(
                    "shrink-0 tabular-nums",
                    balance > 0 ? "font-semibold" : "text-sm text-muted-foreground",
                  )}
                >
                  {balance > 0 ? formatMoney(balance) : describeBalance(balance)}
                </span>
              ),
            }))}
            searchLabel="Buscar cliente"
            placeholder="Buscar por nombre"
            emptyMessage="No hay nadie con ese nombre. Para fiarle, tocá Anotar."
          />
        </>
      )}
    </>
  );
}
