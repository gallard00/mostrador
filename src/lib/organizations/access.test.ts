import { expect, test } from "vitest";

import { buildAccessMessage } from "@/lib/organizations/access";
import { whatsappShareUrl } from "@/lib/whatsapp";

test("el mensaje lleva el link y las credenciales, y sobrevive al link de WhatsApp", () => {
  const message = buildAccessMessage({
    organizationName: "Almacén & Cía",
    url: "https://mostrador.example/almacen-cia",
    email: "ana@example.com",
    temporaryPassword: "k7mq-x2np-9hda",
  });

  expect(message).toContain("https://mostrador.example/almacen-cia");
  expect(message).toContain("ana@example.com");
  expect(message).toContain("k7mq-x2np-9hda");
  expect(new URL(whatsappShareUrl(message)).searchParams.get("text")).toBe(message);
});
