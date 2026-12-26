/** Lo que el dueño necesita para entrar. La contraseña no se guarda: se muestra una sola vez. */
export type OwnerAccess = {
  organizationName: string;
  url: string;
  email: string;
  temporaryPassword: string;
};

export function buildAccessMessage(access: OwnerAccess) {
  return [
    `¡Hola! Ya está listo el acceso de ${access.organizationName} en Mostrador.`,
    "",
    `Link: ${access.url}`,
    `Email: ${access.email}`,
    `Contraseña temporal: ${access.temporaryPassword}`,
    "",
    "La primera vez que ingreses te va a pedir que elijas una contraseña nueva.",
  ].join("\n");
}

/** Sin número: WhatsApp abre la lista de contactos para elegir a quién mandarlo. */
export function whatsappShareUrl(message: string) {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
