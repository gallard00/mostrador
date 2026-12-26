import { addDays, formatDay, formatShortDay } from "@/lib/dates";

/** Dos días de Buenos Aires, como "2026-12-28". Los dos cuentan. */
export type DayRange = { from: string; to: string };

export const PERIOD_LABEL = {
  hoy: "Hoy",
  semana: "7 días",
  mes: "Este mes",
  "mes-pasado": "Mes pasado",
};

export type PeriodKey = keyof typeof PERIOD_LABEL;

export const PERIOD_KEYS = Object.keys(PERIOD_LABEL) as PeriodKey[];

/** El período que llega por la URL. Si no se entiende, hoy. */
export function parsePeriod(value: unknown): PeriodKey {
  return PERIOD_KEYS.find((key) => key === value) ?? "hoy";
}

/** Los días de un período, y los del anterior para comparar la misma cantidad de días. */
export function periodRanges(
  key: PeriodKey,
  today: string,
): { current: DayRange; previous: DayRange } {
  switch (key) {
    case "hoy":
      return { current: singleDay(today), previous: singleDay(addDays(today, -1)) };
    case "semana":
      return {
        current: { from: addDays(today, -6), to: today },
        previous: { from: addDays(today, -13), to: addDays(today, -7) },
      };
    case "mes": {
      const lastMonth = monthBefore(today);
      const sameDay = lastMonth.from.slice(0, 8) + today.slice(8);
      return {
        current: { from: firstOfMonth(today), to: today },
        // El 31 de marzo se compara con todo febrero.
        previous: { from: lastMonth.from, to: sameDay < lastMonth.to ? sameDay : lastMonth.to },
      };
    }
    case "mes-pasado": {
      const lastMonth = monthBefore(today);
      return { current: lastMonth, previous: monthBefore(lastMonth.from) };
    }
  }
}

/** "lunes 28 de diciembre" o "del 1/12 al 28/12" */
export function describeRange({ from, to }: DayRange) {
  if (from === to) return formatDay(from);
  return `del ${formatShortDay(from)} al ${formatShortDay(to)}`;
}

function singleDay(day: string): DayRange {
  return { from: day, to: day };
}

function firstOfMonth(day: string) {
  return `${day.slice(0, 8)}01`;
}

/** El mes completo anterior al de ese día. */
function monthBefore(day: string): DayRange {
  const to = addDays(firstOfMonth(day), -1);
  return { from: firstOfMonth(to), to };
}
