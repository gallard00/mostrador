import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
  type PaymentMethod,
} from "@/app/[slug]/(privado)/caja/payment-methods";

type MethodPickerProps = {
  name: string;
  legend: string;
  defaultMethod?: PaymentMethod;
  error?: string;
};

/** Los medios de pago como botones: se elige con un toque, sin abrir una lista. */
export function MethodPicker({ name, legend, defaultMethod, error }: MethodPickerProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {PAYMENT_METHODS.map((method) => (
          <label
            key={method}
            className="flex h-12 grow cursor-pointer items-center justify-center rounded-md border border-input bg-background px-4 font-medium transition-colors has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={method}
              defaultChecked={method === defaultMethod}
              className="sr-only"
            />
            {PAYMENT_METHOD_LABEL[method]}
          </label>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </fieldset>
  );
}
