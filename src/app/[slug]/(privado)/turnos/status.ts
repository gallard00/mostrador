import type { Enums } from "@/lib/supabase/database.types";

export type AppointmentStatus = Enums<"appointment_status">;

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  pendiente: "A confirmar",
  confirmado: "Confirmado",
  cancelado: "Cancelado",
  cumplido: "Atendido",
};

/**
 * A qué estados puede pasar cada uno. Sirve para mostrar solo los botones que valen; la
 * regla la aplica la base (`private.appointment_transitions`) y un test controla que coincidan.
 */
export const NEXT_STATUSES: Record<AppointmentStatus, readonly AppointmentStatus[]> = {
  pendiente: ["confirmado", "cancelado"],
  confirmado: ["cumplido", "cancelado"],
  cancelado: [],
  cumplido: [],
};
