"use client";

import type { ServiceState } from "@/app/[slug]/(privado)/turnos/actions";
import type { Service } from "@/app/[slug]/(privado)/turnos/queries";
import { DURATIONS, parseService } from "@/app/[slug]/(privado)/turnos/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { MoneyInput } from "@/components/money-input";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useValidatedForm } from "@/components/use-validated-form";
import { formatDuration } from "@/lib/dates";
import { toMoneyText } from "@/lib/money";

type ServiceFormProps = {
  /** createService o updateService, con sus primeros datos ya puestos. */
  action: (previous: ServiceState, formData: FormData) => Promise<ServiceState>;
  service?: Service;
};

export function ServiceForm({ action, service }: ServiceFormProps) {
  const { pending, errors, message, handleSubmit } = useValidatedForm(action, {}, parseService);

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      <FormField name="name" label="Nombre" error={errors?.name}>
        {(field) => (
          <Input
            {...field}
            autoComplete="off"
            autoCapitalize="sentences"
            placeholder="Corte de pelo"
            defaultValue={service?.name}
          />
        )}
      </FormField>
      <FormField name="duration_minutes" label="¿Cuánto dura?" error={errors?.duration_minutes}>
        {(field) => (
          <Select {...field} defaultValue={service?.duration_minutes ?? 30}>
            {DURATIONS.map((minutes) => (
              <option key={minutes} value={minutes}>
                {formatDuration(minutes)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField name="price" label="Precio (opcional)" error={errors?.price}>
        {(field) => (
          <MoneyInput
            {...field}
            defaultValue={service?.price ? toMoneyText(service.price) : undefined}
          />
        )}
      </FormField>

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        Guardar
      </SubmitButton>
    </form>
  );
}
