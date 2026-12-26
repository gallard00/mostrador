import { dayOf, formatTime } from "@/lib/dates";

export type Slot = { startsAt: string; time: string };

/** Los horarios libres agrupados por día, en el orden en que llegan. */
export function groupByDay(slots: readonly string[]): Map<string, Slot[]> {
  return Map.groupBy(
    slots.map((startsAt) => ({ startsAt, time: formatTime(startsAt) })),
    ({ startsAt }) => dayOf(startsAt),
  );
}
