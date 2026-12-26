"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { CartEditor } from "@/app/[slug]/(privado)/caja/_components/cart-editor";
import type { SaleState } from "@/app/[slug]/(privado)/caja/actions";
import { cartTotal, type CartLine } from "@/app/[slug]/(privado)/caja/cart";
import { parseSale, type SaleErrors } from "@/app/[slug]/(privado)/caja/schema";
import { CustomerPicker } from "@/components/customer-picker";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { MethodPicker } from "@/components/method-picker";
import { MoneyInput } from "@/components/money-input";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useValidatedForm } from "@/components/use-validated-form";
import type { CustomerListItem } from "@/lib/customers/queries";
import { addMoney, formatMoney, parseMoney, toMoneyText } from "@/lib/money";
import type { PaymentMethod } from "@/lib/payments/methods";
import type { ProductListItem } from "@/lib/products/queries";

type SaleFormProps = {
  /** registerSale, con el negocio ya puesto. */
  action: (previous: SaleState, formData: FormData) => Promise<SaleState>;
  /** Vacío si el negocio no usa Clientes o todavía no cargó ninguno. */
  customers: readonly CustomerListItem[];
  /** Lo mismo con Productos: sin ninguno, se vende solo por monto. */
  products: readonly ProductListItem[];
  /** Los medios que se ofrecen. Incluye "fiado" si el negocio usa ese módulo. */
  methods: readonly PaymentMethod[];
};

export function SaleForm({ action, customers, products, methods }: SaleFormProps) {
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
        methods={methods}
        errors={errors}
        message={message}
        pending={pending}
        focusFirst={!!registered}
      />

      <p role="status" className="text-center font-medium text-primary empty:hidden">
        {registered && !pending && !errors && !message && (
          <>
            <Check className="mr-1 inline size-5 align-text-bottom" aria-hidden />
            {describeRegistered(registered)}
          </>
        )}
      </p>
    </form>
  );
}

/** "Cobraste $ 1.000 y fiaste $ 500" */
function describeRegistered({ collected, credited }: NonNullable<SaleState["registered"]>) {
  if (credited === 0) return `Cobraste ${formatMoney(collected)}`;
  if (collected === 0) return `Fiaste ${formatMoney(credited)}`;
  return `Cobraste ${formatMoney(collected)} y fiaste ${formatMoney(credited)}`;
}

type SaleFieldsProps = Omit<SaleFormProps, "action"> & {
  errors?: SaleErrors;
  message?: string;
  pending: boolean;
  /** Después de cobrar, para seguir con la venta que viene. */
  focusFirst: boolean;
};

function SaleFields({
  customers,
  products,
  methods,
  errors,
  message,
  pending,
  focusFirst,
}: SaleFieldsProps) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [amount, setAmount] = useState("");
  const [secondAmount, setSecondAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("efectivo");
  const [secondMethod, setSecondMethod] = useState<PaymentMethod | null>(null);
  const [isSplit, setIsSplit] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const isCredit = method === "fiado" || secondMethod === "fiado";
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
    setSecondMethod(null);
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
        methods={methods}
        defaultMethod={method}
        onChange={setMethod}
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
            methods={methods}
            onChange={setSecondMethod}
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

      {(showDetails || isCredit) && customers.length > 0 && (
        <CustomerPicker
          customers={customers}
          label={isCredit ? "¿A quién le fiás?" : undefined}
          error={errors?.customerId}
        />
      )}
      {isCredit && customers.length === 0 && (
        <p className="text-sm text-destructive">
          Para fiar, primero cargá a la persona en Clientes.
        </p>
      )}
      {showDetails && (
        <FormField name="description" label="Detalle" error={errors?.description}>
          {(field) => <Input {...field} autoComplete="off" placeholder="Pan y leche" />}
        </FormField>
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

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        {method === "fiado" && !isSplit ? "Fiar" : "Cobrar"}
      </SubmitButton>
    </>
  );
}
