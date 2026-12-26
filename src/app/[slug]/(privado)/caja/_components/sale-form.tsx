"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { CustomerPicker } from "@/app/[slug]/(privado)/caja/_components/customer-picker";
import { MethodPicker } from "@/app/[slug]/(privado)/caja/_components/method-picker";
import type { SaleState } from "@/app/[slug]/(privado)/caja/actions";
import { parseSale, type SaleErrors } from "@/app/[slug]/(privado)/caja/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { MoneyInput } from "@/components/money-input";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useValidatedForm } from "@/components/use-validated-form";
import type { CustomerListItem } from "@/lib/customers/queries";
import { addMoney, formatMoney, parseMoney } from "@/lib/money";

type SaleFormProps = {
  /** registerSale, con el negocio ya puesto. */
  action: (previous: SaleState, formData: FormData) => Promise<SaleState>;
  /** Vacío si el negocio no usa Clientes o todavía no cargó ninguno. */
  customers: readonly CustomerListItem[];
};

export function SaleForm({ action, customers }: SaleFormProps) {
  const { state, pending, errors, message, handleSubmit } = useValidatedForm(
    action,
    {},
    parseSale,
  );
  const { registered } = state;

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      {/* Cambia con cada venta cobrada: así los campos vuelven a quedar vacíos. */}
      <SaleFields
        key={registered?.id}
        customers={customers}
        errors={errors}
        focusAmount={!!registered}
      />

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Cobrando…">
        Cobrar
      </SubmitButton>

      <p role="status" className="text-center font-medium text-primary empty:hidden">
        {registered && !pending && !errors && !message && (
          <>
            <Check className="mr-1 inline size-5 align-text-bottom" aria-hidden />
            Cobraste {formatMoney(registered.total)}
          </>
        )}
      </p>
    </form>
  );
}

type SaleFieldsProps = {
  customers: readonly CustomerListItem[];
  errors?: SaleErrors;
  focusAmount: boolean;
};

function SaleFields({ customers, errors, focusAmount }: SaleFieldsProps) {
  const [amount, setAmount] = useState("");
  const [secondAmount, setSecondAmount] = useState("");
  const [isSplit, setIsSplit] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  return (
    <>
      <FormField
        name="amount"
        label={isSplit ? "Primer monto" : "¿Cuánto cobrás?"}
        error={errors?.amount}
      >
        {(field) => (
          <MoneyInput
            {...field}
            autoFocus={focusAmount}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        )}
      </FormField>
      <MethodPicker
        name="method"
        legend="¿Cómo te paga?"
        defaultMethod="efectivo"
        error={errors?.method}
      />

      {isSplit && (
        <>
          <FormField name="secondAmount" label="Segundo monto" error={errors?.secondAmount}>
            {(field) => (
              <MoneyInput
                {...field}
                autoFocus
                value={secondAmount}
                onChange={(event) => setSecondAmount(event.target.value)}
              />
            )}
          </FormField>
          <MethodPicker
            name="secondMethod"
            legend="¿Y esta parte?"
            error={errors?.secondMethod}
          />
          <p className="text-lg font-semibold">
            Total: {formatMoney(addMoney(parseMoney(amount) ?? 0, parseMoney(secondAmount) ?? 0))}
          </p>
        </>
      )}

      {showDetails && (
        <>
          {customers.length > 0 && <CustomerPicker customers={customers} />}
          <FormField name="description" label="Detalle" error={errors?.description}>
            {(field) => <Input {...field} autoComplete="off" placeholder="Pan y leche" />}
          </FormField>
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => setIsSplit((current) => !current)}>
          {isSplit ? "Cobrar con un solo medio" : "Cobrar con dos medios"}
        </Button>
        {!showDetails && (
          <Button type="button" variant="outline" onClick={() => setShowDetails(true)}>
            {customers.length > 0 ? "Agregar cliente o detalle" : "Agregar detalle"}
          </Button>
        )}
      </div>
    </>
  );
}
