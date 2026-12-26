import { expect, test } from "vitest";

import {
  parseAppointment,
  parseService,
  parseSettings,
} from "@/app/[slug]/(privado)/turnos/schema";

const SERVICE_ID = "a1000000-0000-4000-8000-000000000000";
const CUSTOMER_ID = "c1000000-0000-4000-8000-000000000000";

function form(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [field, value] of Object.entries(fields)) formData.set(field, value);
  return formData;
}

test("un servicio puede no tener precio", () => {
  expect(parseService(form({ name: "Corte", duration_minutes: "30", price: "" })).data).toEqual({
    name: "Corte",
    duration_minutes: 30,
    price: null,
  });
  expect(
    parseService(form({ name: "Corte", duration_minutes: "30", price: "9.000" })).data?.price,
  ).toBe(9000);
  expect(parseService(form({ duration_minutes: "7", price: "gratis" })).errors).toEqual({
    name: "Escribí el nombre.",
    duration_minutes: "Elegí cuánto dura.",
    price: "Escribí el monto. Por ejemplo: 1.500.",
  });
});

const appointment = { serviceId: SERVICE_ID, day: "2026-12-28", time: "09:30" };

test("un turno lleva un cliente de la lista o los datos de uno nuevo", () => {
  expect(parseAppointment(form({ ...appointment, customerId: CUSTOMER_ID })).data?.customer).toEqual(
    { id: CUSTOMER_ID },
  );
  expect(parseAppointment(form({ ...appointment, customerName: "Pedro" })).data?.customer).toEqual({
    name: "Pedro",
    phone: null,
  });
  expect(parseAppointment(form(appointment)).errors?.customer).toMatch(/Elegí un cliente/);
  expect(
    parseAppointment(form({ ...appointment, customerName: "Pedro", customerPhone: "no sé" })).errors
      ?.customer,
  ).toMatch(/solo números/);
});

test("sin servicio, día ni hora, avisa en cada uno", () => {
  expect(Object.keys(parseAppointment(form({ customerId: CUSTOMER_ID })).errors ?? {})).toEqual([
    "serviceId",
    "day",
    "time",
  ]);
});

test("solo cuentan los días marcados", () => {
  const { data } = parseSettings(
    form({
      capacity: "2",
      onlineEnabled: "on",
      "day1.isOpen": "on",
      "day1.opens": "09:00",
      "day1.closes": "13:00",
      "day1.reopens": "16:00",
      "day1.recloses": "20:00",
      "day2.opens": "09:00",
      "day2.closes": "18:00",
    }),
  );
  expect(data).toEqual({
    capacity: 2,
    onlineEnabled: true,
    hours: [
      {
        weekday: 1,
        opens_at: "09:00",
        closes_at: "13:00",
        reopens_at: "16:00",
        recloses_at: "20:00",
      },
    ],
  });
});

test("avisa en el día que está mal", () => {
  const { errors } = parseSettings(
    form({
      capacity: "0",
      "day3.isOpen": "on",
      "day3.opens": "18:00",
      "day3.closes": "09:00",
      "day5.isOpen": "on",
      "day5.opens": "09:00",
      "day5.closes": "13:00",
      "day5.reopens": "",
      "day5.recloses": "",
    }),
  );
  expect(errors).toEqual({
    capacity: "Tiene que ser 1 o más.",
    day3: "Cada horario tiene que ser más tarde que el anterior.",
    day5: "Completá los horarios de este día.",
  });
});
