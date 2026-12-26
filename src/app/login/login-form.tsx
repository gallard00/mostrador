"use client";

import { useActionState, useState, type FormEvent } from "react";

import { login, type LoginState } from "@/app/login/actions";
import { parseLogin, type LoginFieldErrors } from "@/app/login/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";

const initialState: LoginState = { email: "" };

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(login, initialState);
  const [clientErrors, setClientErrors] = useState<LoginFieldErrors | null>(null);

  const errors = clientErrors ?? state.errors;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const result = parseLogin(new FormData(event.currentTarget));
    setClientErrors(result.errors);
    if (result.errors) event.preventDefault();
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="grid gap-5">
      {next && <input type="hidden" name="next" value={next} />}

      <FormField name="email" label="Email" error={errors?.email}>
        {(field) => (
          <Input
            {...field}
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            defaultValue={state.email}
          />
        )}
      </FormField>

      <FormField name="password" label="Contraseña" error={errors?.password}>
        {(field) => <PasswordInput {...field} autoComplete="current-password" />}
      </FormField>

      {state.message && !pending && !clientErrors && (
        <FormMessage>{state.message}</FormMessage>
      )}

      <SubmitButton pending={pending} pendingLabel="Ingresando…">
        Ingresar
      </SubmitButton>
    </form>
  );
}
