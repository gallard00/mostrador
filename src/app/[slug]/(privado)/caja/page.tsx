import Link from "next/link";

import { CashCountForm } from "@/app/[slug]/(privado)/caja/_components/cash-count-form";
import { SaleForm } from "@/app/[slug]/(privado)/caja/_components/sale-form";
import { SalesList } from "@/app/[slug]/(privado)/caja/_components/sales-list";
import { SessionSummary } from "@/app/[slug]/(privado)/caja/_components/session-summary";
import { WithdrawalsSection } from "@/app/[slug]/(privado)/caja/_components/withdrawals-section";
import { openSession, registerSale } from "@/app/[slug]/(privado)/caja/actions";
import { manifest } from "@/app/[slug]/(privado)/caja/manifest";
import {
  getOpenSession,
  getSessionTotals,
  listSales,
  type CashSession,
} from "@/app/[slug]/(privado)/caja/queries";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { Button } from "@/components/ui/button";
import { listCustomers } from "@/lib/customers/queries";
import { formatDateTime } from "@/lib/dates";
import { requireModule } from "@/lib/organizations/membership";
import { MONEY_METHODS, PAYMENT_METHODS } from "@/lib/payments/methods";
import { listProducts } from "@/lib/products/queries";

const RECENT_SALES = 10;

type Organization = Awaited<ReturnType<typeof requireModule>>;

export default async function CajaPage({ params }: PageProps<"/[slug]/caja">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const session = await getOpenSession(organization.id);

  return session ? (
    <OpenRegister organization={organization} session={session} />
  ) : (
    <ClosedRegister slug={slug} />
  );
}

function ClosedRegister({ slug }: { slug: string }) {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-semibold tracking-tight">La caja está cerrada</h1>
      <p className="mt-2 mb-6 text-muted-foreground">
        Contá el efectivo que hay para dar vuelto y abrila para empezar a cobrar.
      </p>
      <ResetOnVisit>
        <CashCountForm
          action={openSession.bind(null, slug)}
          label="Efectivo para empezar"
          submitLabel="Abrir caja"
        />
      </ResetOnVisit>
      <PastSessionsLink slug={slug} />
    </div>
  );
}

type OpenRegisterProps = { organization: Organization; session: CashSession };

async function OpenRegister({ organization, session }: OpenRegisterProps) {
  const basePath = `/${organization.slug}/caja`;
  const usesCustomers = organization.enabledModules.includes("clientes");
  const usesProducts = organization.enabledModules.includes("productos");
  const [totals, sales, customers, products] = await Promise.all([
    getSessionTotals(session.id),
    // Una de más, para saber si hace falta el link que lleva a todas.
    listSales(session.id, RECENT_SALES + 1),
    usesCustomers ? listCustomers(organization.id) : [],
    usesProducts ? listProducts(organization.id) : [],
  ]);

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{manifest.name}</h1>
        <p className="mt-1 mb-6 text-sm text-muted-foreground">
          Abierta desde el {formatDateTime(session.opened_at)}
        </p>
        <ResetOnVisit>
          <SaleForm
            action={registerSale.bind(null, organization.slug)}
            customers={customers}
            products={products}
            methods={
              organization.enabledModules.includes("fiado") ? PAYMENT_METHODS : MONEY_METHODS
            }
          />
        </ResetOnVisit>
      </div>
      <div className="grid grid-cols-1 content-start gap-6">
        <SessionSummary session={session} totals={totals} />
        {sales.length > 0 && (
          <section>
            <h2 className="mb-3 text-lg font-semibold">Últimas ventas</h2>
            <SalesList basePath={basePath} sales={sales.slice(0, RECENT_SALES)} />
            {sales.length > RECENT_SALES && (
              <Button asChild variant="ghost" className="mt-2 w-full">
                <Link href={`${basePath}/ventas`}>Ver todas</Link>
              </Button>
            )}
          </section>
        )}
        <WithdrawalsSection basePath={basePath} sessionId={session.id} />
        <div className="grid grid-cols-2 gap-3">
          <Button asChild variant="outline" size="lg">
            <Link href={`${basePath}/retirar`}>Retirar efectivo</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href={`${basePath}/cerrar`}>Cerrar caja</Link>
          </Button>
        </div>
        <PastSessionsLink slug={organization.slug} />
      </div>
    </div>
  );
}

function PastSessionsLink({ slug }: { slug: string }) {
  return (
    <Button asChild variant="ghost" size="lg" className="mt-2 w-full">
      <Link href={`/${slug}/caja/cierres`}>Ver cierres anteriores</Link>
    </Button>
  );
}
