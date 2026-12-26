import {
  PAYMENT_METHOD_LABEL,
  PAYMENT_METHODS,
  type PaymentMethod,
} from "@/app/[slug]/(privado)/caja/payment-methods";
import { ChoicePicker } from "@/components/choice-picker";

type MethodPickerProps = {
  name: string;
  legend: string;
  defaultMethod?: PaymentMethod;
  error?: string;
};

export function MethodPicker({ defaultMethod, ...props }: MethodPickerProps) {
  return (
    <ChoicePicker
      options={PAYMENT_METHODS}
      labels={PAYMENT_METHOD_LABEL}
      defaultValue={defaultMethod}
      {...props}
    />
  );
}
