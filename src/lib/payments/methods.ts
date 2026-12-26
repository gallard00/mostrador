import type { Enums } from "@/lib/supabase/database.types";

export type PaymentMethod = Enums<"payment_method">;

/** En el orden en que se ofrecen. Si se suma un medio a la base, TypeScript avisa acá. */
export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  qr: "QR",
  debito: "Débito",
  credito: "Crédito",
  fiado: "Fiado",
};

export const PAYMENT_METHODS = Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[];

/** Los medios con los que entra plata. Lo fiado queda a pagar. */
export const MONEY_METHODS = PAYMENT_METHODS.filter((method) => method !== "fiado");
