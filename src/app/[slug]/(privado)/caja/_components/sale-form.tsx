"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { CartEditor } from "@/app/[slug]/(privado)/caja/_components/cart-editor";
import { CustomerPicker } from "@/app/[slug]/(privado)/caja/_components/customer-picker";
import { MethodPicker } from "@/app/[slug]/(privado)/caja/_components/method-picker";
import type { SaleState } from "@/app/[slug]/(privado)/caja/actions";
import { cartTotal, type CartLine } from "@/app/[slug]/(privado)/caja/cart";
import { parseSale, type SaleErrors } from "@/app/[slug]/(privado)/caja/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { MoneyInput } from "@/components/money-input";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useValidatedForm } from "@/components/use-validated-form";
import type { CustomerListItem } from "@/lib/customers/queries";
import { addMoney, formatMoney, parseMoney, toMoneyText } from "@/lib/money";
import type { ProductListItem } from "@/lib/products/queries";

type SaleFormProps = {
  /** registerSale, con el negocio ya puesto. */
  action: (previous: SaleState, formData: FormData) => Promise<SaleState>;
  /** Vacío si el negocio no usa Clientes o todavía no cargó ninguno. */
  customers: readonly CustomerListItem[];
  /** Lo mismo con Productos: sin ninguno, se vende solo por monto. */
  products: readonly ProductListItem[];
};

export function SaleForm({ action, customers, products }: SaleFormProps) {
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
        products={products}
        errors={errors}
        focusFirst={!!registered}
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
  products: readonly ProductListItem[];
  errors?: SaleErrors;
  /** Después de cobrar, para seguir con la venta que viene. */
  focusFirst: boolean;
};

function SaleFields({ customers, products, errors, focusFirst }: SaleFieldsProps) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [amount, setAmount] = useState("");
  const [secondAmount, setSecondAmount] = useState("");
  const [isSplit, setIsSplit] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const productsTotal = cartTotal(cart);
  const charged = addMoney(
    parseMoney(amount) ?? 0,
    isSplit ? (parseMoney(secondAmount) ?? 0) : 0,
  );

  // El monto lo ponen los productos, pero se puede cambiar: un descuento, algo sin cargar.
  function changeCart(lines: CartLine[]) {
    const total = cartTotal(lines);
    setCart(lines);
    setAmount(total > 0 ? toMoneyText(total) : "");
    setSecondAmount("");
  }

  function changeAmount(text: string) {
    setAmount(text);
    // Con dos medios, el segundo monto es lo que falta para llegar al total.
    const rest = addMoney(productsTotal, -(parseMoney(text) ?? 0));
    if (isSplit && productsTotal > 0) setSecondAmount(rest > 0 ? toMoneyText(rest) : "");
  }

  function toggleSplit() {
    setIsSplit((current) => !current);
    if (productsTotal > 0) setAmount(toMoneyText(productsTotal));
    setSecondAmount("");
  }

  return (
    <>
      {products.length > 0 && (
        <CartEditor
          products={products}
          lines={cart}
          onChange={changeCart}
          error={errors?.items}
          autoFocus={focusFirst}
        />
      )}
      <FormField
        name="amount"
        label={isSplit ? "Primer monto" : "¿Cuánto cobrás?"}
        error={errors?.amount}
      >
        {(field) => (
          <MoneyInput
            {...field}
            autoFocus={focusFirst && products.length === 0}
            value={amount}
            onChange={(event) => changeAmount(event.target.value)}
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
                autoFocus={productsTotal === 0}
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
            Total: {formatMoney(charged)}
          </p>
        </>
      )}

      {productsTotal > 0 && charged !== productsTotal && (
        <p className="text-sm text-muted-foreground">
          Los productos suman {formatMoney(productsTotal)}.
        </p>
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
        <Button type="button" variant="outline" onClick={toggleSplit}>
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
