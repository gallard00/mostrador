import { Ranking } from "@/app/[slug]/(privado)/reportes/_components/ranking";
import { ReportCard } from "@/app/[slug]/(privado)/reportes/_components/report-card";
import type { DayRange } from "@/app/[slug]/(privado)/reportes/period";
import { getAppointmentCounts, listTopServices } from "@/app/[slug]/(privado)/reportes/queries";

type AppointmentsReportProps = { organizationId: string; range: DayRange };

export async function AppointmentsReport({ organizationId, range }: AppointmentsReportProps) {
  const [counts, services] = await Promise.all([
    getAppointmentCounts(organizationId, range),
    listTopServices(organizationId, range),
  ]);

  return (
    <>
      <ReportCard title="Turnos">
        <p className="text-4xl font-semibold tracking-tight">{counts.booked_count}</p>
        <p className="mt-1">
          {counts.cancelled_count === 0
            ? "Ninguno cancelado"
            : `Aparte, ${counts.cancelled_count} ${counts.cancelled_count === 1 ? "cancelado" : "cancelados"}`}
        </p>
      </ReportCard>
      {services.length > 0 && (
        <ReportCard title="Servicios más pedidos">
          <Ranking
            items={services.map(({ service_id, name, booked_count }) => ({
              key: service_id,
              name,
              value: booked_count,
              text: String(booked_count),
            }))}
          />
        </ReportCard>
      )}
    </>
  );
}
