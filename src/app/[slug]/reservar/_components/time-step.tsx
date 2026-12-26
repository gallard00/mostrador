import Link from "next/link";

import type { Slot } from "@/app/[slug]/reservar/slots";
import { Button } from "@/components/ui/button";
import { formatDay } from "@/lib/dates";

type TimeStepProps = {
  /** El link de este servicio. Cada día y cada hora le suman lo suyo. */
  serviceHref: string;
  days: ReadonlyMap<string, readonly Slot[]>;
  selectedDay: string;
};

/** Solo aparecen los días con lugar. */
export function TimeStep({ serviceHref, days, selectedDay }: TimeStepProps) {
  return (
    <section className="grid grid-cols-1 gap-6">
      <div>
        <h2 className="mb-3 text-lg font-semibold">¿Qué día?</h2>
        <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2">
          {[...days.keys()].map((day) => (
            <li key={day} className="shrink-0">
              <Button
                asChild
                size="lg"
                variant={day === selectedDay ? "default" : "outline"}
                className="px-4"
              >
                <Link
                  href={`${serviceHref}&dia=${day}`}
                  scroll={false}
                  aria-current={day === selectedDay ? "date" : undefined}
                >
                  {formatDay(day)}
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="mb-3 text-lg font-semibold">¿A qué hora?</h2>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {days.get(selectedDay)?.map(({ time }) => (
            <li key={time}>
              <Button asChild size="lg" variant="outline" className="w-full tabular-nums">
                <Link href={`${serviceHref}&dia=${selectedDay}&hora=${time}`}>{time}</Link>
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
