import { expect, test } from "vitest";

import { formatDateTime, formatTime } from "@/lib/dates";

test("muestra la hora de Buenos Aires, no la del servidor", () => {
  expect(formatTime("2026-12-27T01:05:00Z")).toBe("22:05");
  expect(formatDateTime("2026-12-27T01:05:00Z")).toBe("sáb 26/12 a las 22:05");
});
