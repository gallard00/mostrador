import { ChevronRight } from "lucide-react";
import Link from "next/link";

import type { AppointmentListItem } from "@/app/[slug]/(privado)/turnos/queries";
import { STATUS_LABEL } from "@/app/[slug]/(privado)/turnos/status";
import { dayOf, formatDay, formatTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

type AppointmentListProps = {
  basePath: string;
  appointments: readonly AppointmentListItem[];
  /** Para una lista que mezcla días. */
  showDay?: boolean;
};

export function AppointmentList({ basePath, appointments, showDay }: AppointmentListProps) {
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {appointments.map(({ id, starts_at, status, service_name, customers }) => (
        <li key={id}>
          <Link
            href={`${basePath}/${id}`}
            className={cn(
              "flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none",
              status === "cancelado" && "text-muted-foreground",
            )}
          >
            <p className="w-12 shrink-0 text-lg font-semibold tabular-nums">
              {formatTime(starts_at)}
            </p>
            <div className="min-w-0 flex-1">
              <p className={cn("truncate font-medium", status === "cancelado" && "line-through")}>
                {customers.name}
              </p>
              <p className="truncate text-sm text-muted-foreground">
                {showDay ? `${formatDay(dayOf(starts_at))} · ${service_name}` : service_name}
              </p>
            </div>
            {/* Confirmado es lo normal: se marca solo lo que es distinto. */}
            {status !== "confirmado" && !showDay && (
              <span
                className={cn(
                  "shrink-0 text-sm",
                  status === "pendiente" ? "font-medium text-primary" : "text-muted-foreground",
                )}
              >
                {STATUS_LABEL[status]}
              </span>
            )}
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
