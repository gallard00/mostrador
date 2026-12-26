import { z } from "zod";

import { WEEKDAYS, type DayHours, type DayKey } from "@/app/[slug]/(privado)/turnos/weekdays";
import { isDay } from "@/lib/dates";
import { positiveMoneyField, readText, validate, type FieldErrors } from "@/lib/forms";
import { isUuid } from "@/lib/uuid";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const PHONE = /^[\d\s()+-]{6,30}$/;

export const MAX_CAPACITY = 20;

/** En minutos. Una lista corta se elige más rápido que un número escrito. */
export const DURATIONS = [15, 20, 30, 45, 60, 90, 120, 150, 180, 240];

// Servicio --------------------------------------------------------------------

const serviceSchema = z.object({
  name: z.string().min(1, "Escribí el nombre.").max(80, "Usá hasta 80 letras."),
  duration_minutes: z.coerce
    .number()
    .refine((minutes) => DURATIONS.includes(minutes), "Elegí cuánto dura."),
  price: z
    .string()
    .transform((text) => text || null)
    .pipe(positiveMoneyField.nullable()),
});

export type ServiceErrors = FieldErrors<keyof z.infer<typeof serviceSchema>>;

export function parseService(formData: FormData) {
  return validate(serviceSchema, {
    name: readText(formData, "name"),
    duration_minutes: readText(formData, "duration_minutes"),
    price: readText(formData, "price"),
  });
}

// Turno -----------------------------------------------------------------------

type AppointmentCustomer = { id: string } | { name: string; phone: string | null };

const appointmentSchema = z.object({
  serviceId: z.string().refine(isUuid, "Elegí el servicio."),
  // Uno de la lista o los datos de uno nuevo: son campos que se leen juntos.
  customer: z
    .object({ id: z.string(), name: z.string(), phone: z.string() })
    .transform(({ id, name, phone }, context): AppointmentCustomer => {
      if (isUuid(id)) return { id };

      const message = describeNewCustomerProblem(name, phone);
      if (!message) return { name, phone: phone || null };
      context.addIssue({ code: "custom", message });
      return z.NEVER;
    }),
  day: z.string().refine(isDay, "Elegí el día."),
  time: z.string().regex(TIME, "Elegí la hora."),
});

function describeNewCustomerProblem(name: string, phone: string) {
  if (!name) return "Elegí un cliente o escribí el nombre de uno nuevo.";
  if (name.length > 80) return "Usá hasta 80 letras en el nombre.";
  if (phone && !PHONE.test(phone)) return "En el teléfono usá solo números.";
  return null;
}

export type AppointmentErrors = FieldErrors<keyof z.infer<typeof appointmentSchema>>;

export function parseAppointment(formData: FormData) {
  return validate(appointmentSchema, {
    serviceId: readText(formData, "serviceId"),
    customer: {
      id: readText(formData, "customerId"),
      name: readText(formData, "customerName"),
      phone: readText(formData, "customerPhone"),
    },
    day: readText(formData, "day"),
    time: readText(formData, "time"),
  });
}

// Horarios --------------------------------------------------------------------

/** Los cuatro horarios de un día, vacíos si no se usan. null: ese día no se atiende. */
const dayField = z
  .object({
    isOpen: z.boolean(),
    hasBreak: z.boolean(),
    opens: z.string(),
    closes: z.string(),
    reopens: z.string(),
    recloses: z.string(),
  })
  .transform((day, context): DayHours | null => {
    const { isOpen, hasBreak, opens, closes, reopens, recloses } = day;
    if (!isOpen) return null;

    const times = hasBreak ? [opens, closes, reopens, recloses] : [opens, closes];
    const message = describeHoursProblem(times);
    if (message) {
      context.addIssue({ code: "custom", message });
      return z.NEVER;
    }
    return {
      opens_at: opens,
      closes_at: closes,
      reopens_at: hasBreak ? reopens : null,
      recloses_at: hasBreak ? recloses : null,
    };
  });

function describeHoursProblem(times: readonly string[]) {
  if (!times.every((time) => TIME.test(time))) return "Completá los horarios de este día.";
  // "09:00" < "13:00" también vale como texto, porque siempre llevan dos cifras.
  const inOrder = times.every((time, index) => index === 0 || times[index - 1] < time);
  return inOrder ? null : "Cada horario tiene que ser más tarde que el anterior.";
}

const settingsSchema = z.object({
  capacity: z.coerce
    .number("Escribí un número.")
    .int("Escribí un número entero.")
    .min(1, "Tiene que ser 1 o más.")
    .max(MAX_CAPACITY, `Puede ser hasta ${MAX_CAPACITY}.`),
  onlineEnabled: z.boolean(),
  day1: dayField,
  day2: dayField,
  day3: dayField,
  day4: dayField,
  day5: dayField,
  day6: dayField,
  day7: dayField,
} satisfies Record<DayKey, typeof dayField> & Record<string, z.ZodType>);

export type SettingsErrors = FieldErrors<keyof z.infer<typeof settingsSchema>>;

export function parseSettings(formData: FormData) {
  const readDay = (key: DayKey) => ({
    isOpen: formData.has(`${key}.isOpen`),
    // Los campos del segundo tramo solo están si se eligió cortar al mediodía.
    hasBreak: formData.has(`${key}.reopens`),
    opens: readText(formData, `${key}.opens`),
    closes: readText(formData, `${key}.closes`),
    reopens: readText(formData, `${key}.reopens`),
    recloses: readText(formData, `${key}.recloses`),
  });
  const { data, errors } = validate(settingsSchema, {
    capacity: readText(formData, "capacity"),
    onlineEnabled: formData.has("onlineEnabled"),
    day1: readDay("day1"),
    day2: readDay("day2"),
    day3: readDay("day3"),
    day4: readDay("day4"),
    day5: readDay("day5"),
    day6: readDay("day6"),
    day7: readDay("day7"),
  });
  if (errors) return { data: null, errors };

  const hours = WEEKDAYS.flatMap(({ key, weekday }) => {
    const day = data[key];
    return day ? [{ weekday, ...day }] : [];
  });
  return {
    data: { capacity: data.capacity, onlineEnabled: data.onlineEnabled, hours },
    errors: null,
  };
}
