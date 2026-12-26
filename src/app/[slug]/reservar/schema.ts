import { z } from "zod";

import { readText, validate, type FieldErrors } from "@/lib/forms";
import { parsePhone } from "@/lib/phone";

const bookingSchema = z.object({
  name: z.string().min(1, "Escribí tu nombre.").max(80, "Usá hasta 80 letras."),
  phone: z.string().transform((text, context) => {
    const phone = parsePhone(text);
    if (phone) return phone;
    context.addIssue({
      code: "custom",
      message: "Escribilo con el código de área. Por ejemplo: 11 5555-5555.",
    });
    return z.NEVER;
  }),
});

export type BookingErrors = FieldErrors<keyof z.infer<typeof bookingSchema>>;

export function parseBooking(formData: FormData) {
  return validate(bookingSchema, {
    name: readText(formData, "name"),
    phone: readText(formData, "phone"),
  });
}
