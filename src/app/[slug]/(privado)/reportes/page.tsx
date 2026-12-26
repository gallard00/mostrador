import { AppointmentsReport } from "@/app/[slug]/(privado)/reportes/_components/appointments-report";
import { PeriodPicker } from "@/app/[slug]/(privado)/reportes/_components/period-picker";
import { SalesReport } from "@/app/[slug]/(privado)/reportes/_components/sales-report";
import { manifest } from "@/app/[slug]/(privado)/reportes/manifest";
import { describeRange, parsePeriod, periodRanges } from "@/app/[slug]/(privado)/reportes/period";
import { today } from "@/lib/dates";
import { requireModule } from "@/lib/organizations/membership";

/** Cada módulo prendido suma sus reportes. Sin Caja ni Turnos no hay nada para contar. */
export default async function ReportesPage({
  params,
  searchParams,
}: PageProps<"/[slug]/reportes">) {
  const [{ slug }, { periodo }] = await Promise.all([params, searchParams]);
  const { id, enabledModules } = await requireModule(slug, manifest.key);
  const usesRegister = enabledModules.includes("caja");
  const usesAppointments = enabledModules.includes("turnos");
  const period = parsePeriod(periodo);
  const { current, previous } = periodRanges(period, today());

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">{manifest.name}</h1>
      {usesRegister || usesAppointments ? (
        <>
          <p className="mt-1 mb-5 text-sm text-muted-foreground first-letter:uppercase">
            {describeRange(current)}
          </p>
          <PeriodPicker basePath={`/${slug}/reportes`} selected={period} />
          <div className="mt-6 grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            {usesRegister && (
              <SalesReport
                organizationId={id}
                current={current}
                previous={previous}
                showProducts={enabledModules.includes("productos")}
              />
            )}
            {usesAppointments && <AppointmentsReport organizationId={id} range={current} />}
          </div>
        </>
      ) : (
        <p className="mt-2 text-muted-foreground">
          Los reportes salen de las ventas y de los turnos. Cuando uses Caja o Turnos, los vas a ver
          acá.
        </p>
      )}
    </>
  );
}
