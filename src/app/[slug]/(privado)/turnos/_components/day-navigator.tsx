import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { addDays, formatDay } from "@/lib/dates";

type DayNavigatorProps = { basePath: string; day: string; today: string };

export function DayNavigator({ basePath, day, today }: DayNavigatorProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <DayLink basePath={basePath} day={addDays(day, -1)} label="Día anterior">
        <ChevronLeft className="size-5" />
      </DayLink>
      <div className="min-w-0 text-center">
        <h2 className="text-lg font-semibold first-letter:uppercase">{formatDay(day)}</h2>
        {day === today ? (
          <p className="text-sm text-muted-foreground">Hoy</p>
        ) : (
          <Link href={basePath} className="text-sm text-primary underline underline-offset-4">
            Volver a hoy
          </Link>
        )}
      </div>
      <DayLink basePath={basePath} day={addDays(day, 1)} label="Día siguiente">
        <ChevronRight className="size-5" />
      </DayLink>
    </div>
  );
}

type DayLinkProps = { basePath: string; day: string; label: string; children: React.ReactNode };

function DayLink({ basePath, day, label, children }: DayLinkProps) {
  return (
    <Button asChild variant="outline" size="icon" className="size-12">
      <Link href={`${basePath}?dia=${day}`} aria-label={label}>
        {children}
      </Link>
    </Button>
  );
}
