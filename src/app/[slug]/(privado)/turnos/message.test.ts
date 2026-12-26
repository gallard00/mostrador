import { expect, test } from "vitest";

import { buildAppointmentMessage } from "@/app/[slug]/(privado)/turnos/message";

const appointment = {
  starts_at: "2026-12-28T12:30:00Z",
  service_name: "Corte",
  customers: { name: "Marta" },
};

test("el aviso dice qué, dónde y cuándo, con la hora de Buenos Aires", () => {
  expect(buildAppointmentMessage({ ...appointment, status: "confirmado" }, "Corte Fino")).toBe(
    "¡Hola, Marta! Tu turno en Corte Fino está confirmado: Corte, el lunes 28 de diciembre a las 09:30.",
  );
});

test("solo se avisa cuando se confirma o se cancela", () => {
  expect(buildAppointmentMessage({ ...appointment, status: "cancelado" }, "X")).toMatch(/cancelar/);
  expect(buildAppointmentMessage({ ...appointment, status: "pendiente" }, "X")).toBeNull();
  expect(buildAppointmentMessage({ ...appointment, status: "cumplido" }, "X")).toBeNull();
});
