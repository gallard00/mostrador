import { Constants, type Enums } from "@/lib/supabase/database.types";

export type BusinessType = Enums<"business_type">;

export const BUSINESS_TYPES = Constants.public.Enums.business_type;

const STORE_MODULES = ["productos", "stock", "caja", "fiado", "clientes", "reportes"];
const SALON_MODULES = ["turnos", "clientes", "caja", "reportes"];

type BusinessTypeInfo = {
  label: string;
  /** Módulos que se sugieren al dar de alta el negocio. Se pueden cambiar. */
  suggestedModules: readonly string[];
};

// Al ser un Record, si se agrega un rubro en la base TypeScript obliga a completarlo acá.
export const BUSINESS_TYPE_INFO: Record<BusinessType, BusinessTypeInfo> = {
  mercado: { label: "Mercado", suggestedModules: STORE_MODULES },
  almacen: { label: "Almacén", suggestedModules: STORE_MODULES },
  kiosco: { label: "Kiosco", suggestedModules: STORE_MODULES },
  peluqueria: { label: "Peluquería", suggestedModules: SALON_MODULES },
  barberia: { label: "Barbería", suggestedModules: SALON_MODULES },
  otro: { label: "Otro", suggestedModules: ["clientes", "caja"] },
};
