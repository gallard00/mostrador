"use client";

import { Check } from "lucide-react";

import type { ProductState } from "@/app/[slug]/(privado)/productos/actions";
import type { Product } from "@/app/[slug]/(privado)/productos/queries";
import { parseProduct, type ProductErrors } from "@/app/[slug]/(privado)/productos/schema";
import { UNIT_LABEL, UNITS } from "@/app/[slug]/(privado)/productos/units";
import { ChoicePicker } from "@/components/choice-picker";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { MoneyInput } from "@/components/money-input";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { useValidatedForm } from "@/components/use-validated-form";
import { toMoneyText } from "@/lib/money";

type ProductFormProps = {
  /** createProduct o updateProduct, con sus primeros datos ya puestos. */
  action: (previous: ProductState, formData: FormData) => Promise<ProductState>;
  product?: Product;
};

export function ProductForm({ action, product }: ProductFormProps) {
  const { state, pending, errors, message, handleSubmit } = useValidatedForm(
    action,
    {},
    parseProduct,
  );
  const { created } = state;

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      {/* Cambia con cada producto creado: así los campos quedan vacíos para el siguiente. */}
      <ProductFields key={created?.id} product={product} errors={errors} focusName={!!created} />

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        Guardar
      </SubmitButton>

      <p role="status" className="text-center font-medium text-primary empty:hidden">
        {created && !pending && !errors && !message && (
          <>
            <Check className="mr-1 inline size-5 align-text-bottom" aria-hidden />
            Guardaste {created.name}. Podés cargar otro.
          </>
        )}
      </p>
    </form>
  );
}

type ProductFieldsProps = { product?: Product; errors?: ProductErrors; focusName: boolean };

function ProductFields({ product, errors, focusName }: ProductFieldsProps) {
  return (
    <>
      <FormField name="name" label="Nombre" error={errors?.name}>
        {(field) => (
          <Input
            {...field}
            autoFocus={focusName}
            autoComplete="off"
            autoCapitalize="sentences"
            defaultValue={product?.name}
          />
        )}
      </FormField>
      <ChoicePicker
        name="unit"
        legend="¿Cómo se vende?"
        options={UNITS}
        labels={UNIT_LABEL}
        defaultValue={product?.unit ?? "unidad"}
        error={errors?.unit}
      />
      <FormField name="price" label="Precio" error={errors?.price}>
        {(field) => (
          <MoneyInput {...field} defaultValue={product && toMoneyText(product.price)} />
        )}
      </FormField>
    </>
  );
}
