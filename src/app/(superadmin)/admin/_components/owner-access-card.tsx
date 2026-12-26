"use client";

import { Check, Copy, MessageCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  buildAccessMessage,
  whatsappShareUrl,
  type OwnerAccess,
} from "@/lib/organizations/access";

/** Link y credenciales para mandarle al dueño. */
export function OwnerAccessCard({ access }: { access: OwnerAccess }) {
  const [copied, setCopied] = useState(false);
  const message = buildAccessMessage(access);

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      // Sin permiso para copiar: el texto queda a la vista para seleccionarlo a mano.
      setCopied(false);
    }
  }

  return (
    <section className="grid gap-4 rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">
        Mandale estos datos al dueño ahora: la contraseña no se vuelve a mostrar.
      </p>
      <p className="rounded-md bg-muted p-3 text-sm break-words whitespace-pre-wrap">{message}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button asChild size="lg">
          <a href={whatsappShareUrl(message)} target="_blank" rel="noreferrer">
            <MessageCircle />
            Mandar por WhatsApp
          </a>
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={copyMessage}>
          {copied ? <Check /> : <Copy />}
          {copied ? "Copiado" : "Copiar"}
        </Button>
      </div>
    </section>
  );
}
