"use client";

import { useState } from "react";

import type { CashCountState } from "@/app/[slug]/(privado)/caja/actions";
import { describeDifference } from "@/app/[slug]/(privado)/caja/difference";
import { parseCashCount } from "@/app/[slug]/(privado)/caja/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { MoneyInput } from "@/components/money-input";
import { SubmitButton } from "@/components/submit-button";
import { useValidatedForm } from "@/components/use-validated-form";
import { addMoney, parseMoney } from "@/lib/money";

type CashCountFormProps = {
  /** openSession o closeSession, con sus primeros datos ya puestos. */
  action: (previous: CashCountState, formData: FormData) => Promise<CashCountState>;
  label: string;
  submitLabel: string;
  /** Al cerrar: lo que tiene que haber, para mostrar la diferencia mientras se escribe. */
  expected?: number;
};

/** Contar el efectivo de la caja, al abrirla o al cerrarla. */
export function CashCountForm({ action, label, submitLabel, expected }: CashCountFormProps) {
  const { pending, errors, message, handleSubmit } = useValidatedForm(action, {}, parseCashCount);
  const [amount, setAmount] = useState("");
  const counted = parseMoney(amount);

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      <FormField name="amount" label={label} error={errors?.amount}>
        {(field) => (
          <MoneyInput
            {...field}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        )}
      </FormField>

      {expected !== undefined && counted !== null && (
        <p role="status" className="text-lg font-semibold">
          {describeDifference(addMoney(counted, -expected))}
        </p>
      )}
      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
