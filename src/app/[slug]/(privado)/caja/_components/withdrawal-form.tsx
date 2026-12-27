"use client";

import type { WithdrawalState } from "@/app/[slug]/(privado)/caja/actions";
import { parseWithdrawal } from "@/app/[slug]/(privado)/caja/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { MoneyInput } from "@/components/money-input";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { useValidatedForm } from "@/components/use-validated-form";

type WithdrawalFormProps = {
  /** registerWithdrawal, con el negocio ya puesto. */
  action: (previous: WithdrawalState, formData: FormData) => Promise<WithdrawalState>;
};

export function WithdrawalForm({ action }: WithdrawalFormProps) {
  const { pending, errors, message, handleSubmit } = useValidatedForm(action, {}, parseWithdrawal);

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      <FormField name="amount" label="¿Cuánto sacás?" error={errors?.amount}>
        {(field) => <MoneyInput {...field} />}
      </FormField>
      <FormField name="description" label="¿Para qué?" error={errors?.description}>
        {(field) => <Input {...field} autoComplete="off" placeholder="Pago al panadero" />}
      </FormField>

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        Anotar retiro
      </SubmitButton>
    </form>
  );
}
