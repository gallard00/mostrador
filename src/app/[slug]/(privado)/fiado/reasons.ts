import type { Enums } from "@/lib/supabase/database.types";

export const REASON_LABEL: Record<Enums<"credit_reason">, string> = {
  venta: "Compró fiado",
  anotado: "Anotado",
  pago: "Pagó",
};
