"use client";

import { Check, Copy, MessageCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { whatsappShareUrl } from "@/lib/whatsapp";

/** Un mensaje listo para mandar por WhatsApp o copiar. */
export function ShareMessage({ message }: { message: string }) {
  const [copied, setCopied] = useState(false);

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
    <>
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
    </>
  );
}
