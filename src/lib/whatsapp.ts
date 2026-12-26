/** Sin número: WhatsApp abre la lista de contactos para elegir a quién mandarlo. */
export function whatsappShareUrl(message: string) {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

/** Abre el chat con un celular argentino, dado por sus 10 números. */
export function whatsappChatUrl(phone: string, message: string) {
  // 54 es Argentina y el 9 indica que es un celular.
  return `https://wa.me/549${phone}?text=${encodeURIComponent(message)}`;
}
