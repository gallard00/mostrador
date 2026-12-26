"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import type { PaymentState } from "@/app/[slug]/(privado)/fiado/actions";
import { parsePayment, type PaymentErrors } from "@/app/[slug]/(privado)/fiado/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { MethodPicker } from "@/components/method-picker";
import { MoneyInput } from "@/components/money-input";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { useValidatedForm } from "@/components/use-validated-form";
import { toMoneyText } from "@/lib/money";
import { MONEY_METHODS } from "@/lib/payments/methods";

type PaymentFormProps = {
  /** registerPayment, con el negocio y el cliente ya puestos. */
  action: (previous: PaymentState, formData: FormData) => Promise<PaymentState>;
  balance: number;
};

/** El cliente paga todo lo que debe o una parte. */
export function PaymentForm({ action, balance }: PaymentFormProps) {
  const { state, pending, errors, message, handleSubmit } = useValidatedForm(
    action,
    {},
    parsePayment,
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      {/* Cambia con cada pago guardado: así los campos vuelven a quedar vacíos. */}
      <PaymentFields key={state.savedAt} balance={balance} errors={errors} />

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        Cobrar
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

function PaymentFields({ balance, errors }: { balance: number; errors?: PaymentErrors }) {
  const [amount, setAmount] = useState("");

  return (
    <>
      <div className="grid gap-2">
        <FormField name="amount" label="¿Cuánto te paga?" error={errors?.amount}>
          {(field) => (
            <MoneyInput
              {...field}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          )}
        </FormField>
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          onClick={() => setAmount(toMoneyText(balance))}
        >
          Paga todo
        </Button>
      </div>
      <MethodPicker
        name="method"
        legend="¿Cómo te paga?"
        methods={MONEY_METHODS}
        defaultMethod="efectivo"
        error={errors?.method}
      />
    </>
  );
}
