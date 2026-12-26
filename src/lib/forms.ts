import { z } from "zod";

import { parseMoney } from "@/lib/money";

/** El primer mensaje de cada campo que está mal. */
export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

/** Valida los campos de un formulario: devuelve los datos limpios o un error por campo. */
export function validate<Schema extends z.ZodObject>(
  schema: Schema,
  values: Record<keyof z.infer<Schema>, unknown>,
) {
  type Errors = FieldErrors<Extract<keyof z.infer<Schema>, string>>;

  const result = schema.safeParse(values);
  if (result.success) return { data: result.data, errors: null };

  const errors: Errors = {};
  for (const issue of result.error.issues) {
    errors[issue.path[0] as keyof Errors] ??= issue.message;
  }
  return { data: null, errors };
}

/** El texto de un campo sin espacios de más. Uno que no llegó cuenta como vacío. */
export function readText(formData: FormData, field: string) {
  const value = formData.get(field);
  return typeof value === "string" ? value.trim() : "";
}

/** Un campo con un monto escrito a mano. */
export const moneyField = z.string().transform((text, context) => {
  const amount = parseMoney(text);
  if (amount !== null) return amount;
  context.addIssue({ code: "custom", message: "Escribí el monto. Por ejemplo: 1.500." });
  return z.NEVER;
});

export const positiveMoneyField = moneyField.refine(
  (amount) => amount > 0,
  "Tiene que ser más que cero.",
);
