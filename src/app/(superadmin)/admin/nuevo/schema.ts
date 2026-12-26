import { z } from "zod";

import { BUSINESS_TYPES } from "@/lib/organizations/business-types";
import { isReservedSlug, isValidSlug } from "@/lib/organizations/slug";

const NAME_MAX_LENGTH = 80;

/** Se usa en el formulario (respuesta inmediata) y en la Server Action (la que vale). */
const newOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Escribí el nombre del negocio.")
    .max(NAME_MAX_LENGTH, `Usá hasta ${NAME_MAX_LENGTH} letras.`),
  slug: z
    .string()
    .trim()
    .refine(isValidSlug, "Usá solo minúsculas sin acentos, números y guiones. Por ejemplo: la-vid.")
    .refine((slug) => !isReservedSlug(slug), "Esa palabra está reservada. Elegí otra."),
  businessType: z.enum(BUSINESS_TYPES, "Elegí el rubro."),
  modules: z.array(z.string()).min(1, "Elegí al menos un módulo."),
  ownerName: z
    .string()
    .trim()
    .min(1, "Escribí el nombre del dueño.")
    .max(NAME_MAX_LENGTH, `Usá hasta ${NAME_MAX_LENGTH} letras.`),
  ownerEmail: z.string().trim().toLowerCase().pipe(z.email("Escribí un email válido.")),
});

type NewOrganizationField = keyof z.infer<typeof newOrganizationSchema>;
export type NewOrganizationErrors = Partial<Record<NewOrganizationField, string>>;

export function parseNewOrganization(formData: FormData) {
  const text = (field: NewOrganizationField) => formData.get(field) ?? "";
  const result = newOrganizationSchema.safeParse({
    name: text("name"),
    slug: text("slug"),
    businessType: text("businessType"),
    modules: formData.getAll("modules"),
    ownerName: text("ownerName"),
    ownerEmail: text("ownerEmail"),
  });
  if (result.success) return { data: result.data, errors: null };

  const errors: NewOrganizationErrors = {};
  for (const issue of result.error.issues) {
    // Un error por campo: el primero.
    errors[issue.path[0] as NewOrganizationField] ??= issue.message;
  }
  return { data: null, errors };
}
