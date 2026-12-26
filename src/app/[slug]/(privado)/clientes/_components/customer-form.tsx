"use client";

import type { CustomerState } from "@/app/[slug]/(privado)/clientes/actions";
import type { Customer } from "@/app/[slug]/(privado)/clientes/queries";
import { parseCustomer } from "@/app/[slug]/(privado)/clientes/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { useValidatedForm } from "@/components/use-validated-form";

type CustomerFormProps = {
  /** createCustomer o updateCustomer, con sus primeros datos ya puestos. */
  action: (previous: CustomerState, formData: FormData) => Promise<CustomerState>;
  customer?: Customer;
};

export function CustomerForm({ action, customer }: CustomerFormProps) {
  const { pending, errors, message, handleSubmit } = useValidatedForm(action, {}, parseCustomer);

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      <FormField name="name" label="Nombre" error={errors?.name}>
        {(field) => (
          <Input
            {...field}
            autoComplete="off"
            autoCapitalize="words"
            defaultValue={customer?.name}
          />
        )}
      </FormField>
      <FormField name="phone" label="Teléfono (opcional)" error={errors?.phone}>
        {(field) => (
          <Input
            {...field}
            type="tel"
            autoComplete="off"
            defaultValue={customer?.phone ?? undefined}
          />
        )}
      </FormField>
      <FormField name="notes" label="Notas (opcional)" error={errors?.notes}>
        {(field) => (
          <Input {...field} autoComplete="off" defaultValue={customer?.notes ?? undefined} />
        )}
      </FormField>

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        Guardar
      </SubmitButton>
    </form>
  );
}
