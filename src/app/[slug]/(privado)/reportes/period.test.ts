import { expect, test } from "vitest";

import { describeRange, parsePeriod, periodRanges } from "@/app/[slug]/(privado)/reportes/period";

test("compara siempre con la misma cantidad de días", () => {
  expect(periodRanges("hoy", "2026-12-01")).toEqual({
    current: { from: "2026-12-01", to: "2026-12-01" },
    previous: { from: "2026-11-30", to: "2026-11-30" },
  });
  expect(periodRanges("semana", "2026-12-26")).toEqual({
    current: { from: "2026-12-20", to: "2026-12-26" },
    previous: { from: "2026-12-13", to: "2026-12-19" },
  });
  expect(periodRanges("mes", "2026-12-26")).toEqual({
    current: { from: "2026-12-01", to: "2026-12-26" },
    previous: { from: "2026-11-01", to: "2026-11-26" },
  });
});

test("el mes anterior puede ser más corto", () => {
  expect(periodRanges("mes", "2027-03-31").previous).toEqual({
    from: "2027-02-01",
    to: "2027-02-28",
  });
});

test("en enero, el mes pasado es de otro año", () => {
  expect(periodRanges("mes-pasado", "2027-01-15")).toEqual({
    current: { from: "2026-12-01", to: "2026-12-31" },
    previous: { from: "2026-11-01", to: "2026-11-30" },
  });
});

test("un período que no existe es hoy", () => {
  expect(parsePeriod("mes-pasado")).toBe("mes-pasado");
  expect(parsePeriod("siglo")).toBe("hoy");
  expect(parsePeriod(["mes", "hoy"])).toBe("hoy");
  expect(parsePeriod(undefined)).toBe("hoy");
});

test("describe los días de un período", () => {
  expect(describeRange({ from: "2026-12-28", to: "2026-12-28" })).toBe("lunes 28 de diciembre");
  expect(describeRange({ from: "2026-12-01", to: "2026-12-28" })).toBe("del 1/12 al 28/12");
});
