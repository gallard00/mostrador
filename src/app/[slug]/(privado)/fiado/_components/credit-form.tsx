"use client";

import type { CreditState } from "@/app/[slug]/(privado)/fiado/actions";
import { parseCredit } from "@/app/[slug]/(privado)/fiado/schema";
import { CustomerPicker } from "@/components/customer-picker";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { MoneyInput } from "@/components/money-input";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { useValidatedForm } from "@/components/use-validated-form";
import type { CustomerListItem } from "@/lib/customers/queries";

type CreditFormProps = {
  /** addCredit, con el negocio ya puesto. */
  action: (previous: CreditState, formData: FormData) => Promise<CreditState>;
} & (
  | { customerId: string; customers?: never }
  /** Si todavía no se sabe a quién, la lista para elegir. */
  | { customerId?: never; customers: readonly CustomerListItem[] }
);

/** Anotar algo en la cuenta de un cliente. */
export function CreditForm({ action, customerId, customers }: CreditFormProps) {
  const { pending, errors, message, handleSubmit } = useValidatedForm(action, {}, parseCredit);

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      {customers ? (
        <CustomerPicker
          customers={customers}
          label="¿A quién le fiás?"
          error={errors?.customerId}
        />
      ) : (
        <input type="hidden" name="customerId" value={customerId} />
      )}
      <FormField name="amount" label="¿Cuánto?" error={errors?.amount}>
        {(field) => <MoneyInput {...field} />}
      </FormField>
      <FormField name="description" label="Detalle (opcional)" error={errors?.description}>
        {(field) => <Input {...field} autoComplete="off" placeholder="Lo que debía de antes" />}
      </FormField>

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        Anotar
      </SubmitButton>
    </form>
  );
}
