"use client";

import type { NewEmployeeState } from "@/app/[slug]/(privado)/empleados/actions";
import { parseEmployee } from "@/app/[slug]/(privado)/empleados/schema";
import { AccessCard } from "@/components/access-card";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { useValidatedForm } from "@/components/use-validated-form";

type EmployeeFormProps = {
  /** createEmployee, con el negocio ya puesto. */
  action: (previous: NewEmployeeState, formData: FormData) => Promise<NewEmployeeState>;
};

export function EmployeeForm({ action }: EmployeeFormProps) {
  const { state, pending, errors, message, handleSubmit } = useValidatedForm(
    action,
    {},
    parseEmployee,
  );

  if (state.created) return <AccessCard access={state.created} />;

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      <FormField name="name" label="Nombre" error={errors?.name}>
        {(field) => <Input {...field} autoComplete="off" autoCapitalize="words" />}
      </FormField>
      <FormField name="email" label="Email" error={errors?.email}>
        {(field) => <Input {...field} type="email" autoComplete="off" autoCapitalize="none" />}
      </FormField>
      <p className="text-sm text-muted-foreground">
        Va a poder usar todo lo que tu negocio tiene activado. Algunas cosas, como anular ventas o
        manejar empleados, siguen siendo solo tuyas.
      </p>

      {message && <FormMessage>{message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Creando…">
        Crear acceso
      </SubmitButton>
    </form>
  );
}
