import { formatMoney } from "@/lib/money";

/** La diferencia de un cierre en palabras: negativa si faltó plata, positiva si sobró. */
export function describeDifference(difference: number) {
  if (difference === 0) return "Justo";
  return difference < 0
    ? `Faltan ${formatMoney(-difference)}`
    : `Sobran ${formatMoney(difference)}`;
}
