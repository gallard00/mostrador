import { expect, test } from "vitest";

import { groupByDay } from "@/app/[slug]/reservar/slots";

test("agrupa los horarios por día de Buenos Aires", () => {
  const days = groupByDay(["2026-12-28T12:00:00+00:00", "2026-12-29T01:00:00+00:00"]);
  expect([...days]).toEqual([
    [
      "2026-12-28",
      [
        { startsAt: "2026-12-28T12:00:00+00:00", time: "09:00" },
        { startsAt: "2026-12-29T01:00:00+00:00", time: "22:00" },
      ],
    ],
  ]);
});
