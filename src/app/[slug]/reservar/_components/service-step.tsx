import { ChevronRight } from "lucide-react";
import Link from "next/link";

import type { listBookingServices } from "@/app/[slug]/reservar/actions";
import { formatDuration } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export type BookingService = Awaited<ReturnType<typeof listBookingServices>>[number];

type ServiceStepProps = { basePath: string; services: readonly BookingService[] };

export function ServiceStep({ basePath, services }: ServiceStepProps) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">¿Qué te querés hacer?</h2>
      <ul className="divide-y overflow-hidden rounded-lg border bg-card">
        {services.map(({ id, name, duration_minutes, price }) => (
          <li key={id}>
            <Link
              href={`${basePath}?servicio=${id}`}
              className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium break-words">{name}</p>
                <p className="text-sm text-muted-foreground">{formatDuration(duration_minutes)}</p>
              </div>
              {price !== null && <p className="shrink-0 tabular-nums">{formatMoney(price)}</p>}
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
