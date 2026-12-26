"use client";

import { Check } from "lucide-react";

import type { StockState } from "@/app/[slug]/(privado)/stock/actions";
import {
  parseArrival,
  parseCount,
  parseMinimum,
  type QuantityErrors,
} from "@/app/[slug]/(privado)/stock/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { useValidatedForm } from "@/components/use-validated-form";
import type { ProductUnit } from "@/lib/products/quantity";

type Parser = (formData: FormData) => { errors: QuantityErrors | null };

/** Qué se pregunta y cómo se valida en cada caso. */
const KINDS: Record<
  "arrival" | "count" | "minimum",
  { label: string; submitLabel: string; parse: Parser }
> = {
  arrival: { label: "¿Cuánto llegó?", submitLabel: "Sumar al stock", parse: parseArrival },
  count: { label: "¿Cuánto hay ahora?", submitLabel: "Guardar conteo", parse: parseCount },
  minimum: { label: "Avisar cuando queden", submitLabel: "Guardar aviso", parse: parseMinimum },
};

type QuantityFormProps = {
  kind: keyof typeof KINDS;
  /** La acción de ese caso, con el negocio y el producto ya puestos. */
  action: (previous: StockState, formData: FormData) => Promise<StockState>;
  unit: ProductUnit;
  defaultValue?: string;
};

export function QuantityForm({ kind, action, unit, defaultValue }: QuantityFormProps) {
  const { label, submitLabel, parse } = KINDS[kind];
  const { state, pending, errors, message, handleSubmit } = useValidatedForm(action, {}, parse);

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      <input type="hidden" name="unit" value={unit} />
      <FormField
        name="quantity"
        label={unit === "kilo" ? `${label} (en kilos)` : label}
        error={errors?.quantity}
      >
        {(field) => (
          <Input
            // Cambia al guardar: el campo vuelve a quedar vacío o con el valor nuevo.
            key={state.savedAt}
            {...field}
            inputMode={unit === "kilo" ? "decimal" : "numeric"}
            autoComplete="off"
            className="text-lg font-semibold tabular-nums"
            defaultValue={defaultValue}
          />
        )}
      </FormField>

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        {submitLabel}
      </SubmitButton>

      <p role="status" className="text-center font-medium text-primary empty:hidden">
        {state.savedAt && !pending && !errors && !message && (
          <>
            <Check className="mr-1 inline size-5 align-text-bottom" aria-hidden />
            Listo
          </>
        )}
      </p>
    </form>
  );
}
