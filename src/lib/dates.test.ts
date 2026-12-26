import { expect, test } from "vitest";

import {
  addDays,
  dayOf,
  formatDateTime,
  formatDay,
  formatDuration,
  formatShortDay,
  formatTime,
  formatWeekday,
  isDay,
  toTimestamp,
} from "@/lib/dates";

test("muestra la hora de Buenos Aires, no la del servidor", () => {
  expect(formatTime("2026-12-27T01:05:00Z")).toBe("22:05");
  expect(formatDateTime("2026-12-27T01:05:00Z")).toBe("sáb 26/12 a las 22:05");
});

test("el día es el de Buenos Aires", () => {
  expect(dayOf("2026-12-27T01:05:00Z")).toBe("2026-12-26");
  expect(dayOf(toTimestamp("2026-12-26", "00:00"))).toBe("2026-12-26");
  expect(formatTime(toTimestamp("2026-12-26", "09:30"))).toBe("09:30");
  expect(formatDay("2026-12-28")).toBe("lunes 28 de diciembre");
  expect(formatShortDay("2026-12-28")).toBe("28/12");
  expect(formatWeekday("2026-12-28")).toBe("lun");
});

test("sumar días pasa de mes y de año", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
});

test("reconoce un día que no existe", () => {
  expect(isDay("2026-12-28")).toBe(true);
  expect(isDay("2026-02-31")).toBe(false);
  expect(isDay("2026-13-01")).toBe(false);
  expect(isDay("mañana")).toBe(false);
});

test("muestra la duración en horas y minutos", () => {
  expect([30, 60, 90].map(formatDuration)).toEqual(["30 min", "1 h", "1 h 30 min"]);
});
