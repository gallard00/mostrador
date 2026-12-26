import type { ProductUnit } from "@/lib/products/quantity";

export const UNIT_LABEL: Record<ProductUnit, string> = {
  unidad: "Por unidad",
  kilo: "Por kilo",
};

export const UNITS = Object.keys(UNIT_LABEL) as ProductUnit[];
