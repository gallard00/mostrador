"use client";

import { useActionState, useState } from "react";

import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";

type ConfirmFormProps = {
  action: () => Promise<{ message?: string }>;
  label: string;
  question: string;
  confirmLabel: string;
};

/** Un botón que pregunta antes de hacer algo que no se puede deshacer desde la app. */
export function ConfirmForm({ action, label, question, confirmLabel }: ConfirmFormProps) {
  const [state, submit, pending] = useActionState(action, {});
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full text-destructive hover:text-destructive"
        onClick={() => setAsking(true)}
      >
        {label}
      </Button>
    );
  }

  return (
    <form action={submit} className="grid gap-3 rounded-lg border bg-card p-4">
      <p>{question}</p>
      {state.message && !pending && <FormMessage>{state.message}</FormMessage>}
      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={pending}
          onClick={() => setAsking(false)}
        >
          No
        </Button>
        <SubmitButton pending={pending} pendingLabel="Un momento…" variant="destructive">
          {confirmLabel}
        </SubmitButton>
      </div>
    </form>
  );
}
