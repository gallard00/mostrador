"use client";

import { Check } from "lucide-react";

import type { BookingState } from "@/app/[slug]/reservar/actions";
import { parseBooking } from "@/app/[slug]/reservar/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { useValidatedForm } from "@/components/use-validated-form";

type BookingFormProps = {
  /** requestAppointment, con el negocio, el servicio y el horario ya puestos. */
  action: (previous: BookingState, formData: FormData) => Promise<BookingState>;
  organizationName: string;
};

export function BookingForm({ action, organizationName }: BookingFormProps) {
  const { state, pending, errors, message, handleSubmit } = useValidatedForm(
    action,
    {},
    parseBooking,
  );

  if (state.requested) {
    return (
      <div role="status" className="rounded-lg border bg-card p-4">
        <p className="text-lg font-semibold text-primary">
          <Check className="mr-1 inline size-6 align-text-bottom" aria-hidden />
          Pediste el turno
        </p>
        <p className="mt-2">
          Te guardamos el lugar. {organizationName} te va a confirmar por WhatsApp o por teléfono.
          Si no podés ir, avisale.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      <FormField name="name" label="Tu nombre" error={errors?.name}>
        {(field) => <Input {...field} autoComplete="name" autoCapitalize="words" />}
      </FormField>
      <FormField name="phone" label="Tu celular" error={errors?.phone}>
        {(field) => (
          <Input {...field} type="tel" autoComplete="tel" placeholder="11 5555-5555" />
        )}
      </FormField>

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Reservando…">
        Reservar
      </SubmitButton>
    </form>
  );
}
