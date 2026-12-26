import { ChoicePicker } from "@/components/choice-picker";
import { PAYMENT_METHOD_LABEL, type PaymentMethod } from "@/lib/payments/methods";

type MethodPickerProps = {
  name: string;
  legend: string;
  methods: readonly PaymentMethod[];
  defaultMethod?: PaymentMethod;
  onChange?: (method: PaymentMethod) => void;
  error?: string;
};

export function MethodPicker({ methods, defaultMethod, ...props }: MethodPickerProps) {
  return (
    <ChoicePicker
      options={methods}
      labels={PAYMENT_METHOD_LABEL}
      defaultValue={defaultMethod}
      {...props}
    />
  );
}
