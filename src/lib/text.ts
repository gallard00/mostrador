/** "Peluquería Ñandú" → "Peluqueria Nandu" */
export function stripAccents(text: string) {
  return text
    .normalize("NFD") // separa cada letra de su acento…
    .replace(/\p{Diacritic}/gu, ""); // …y borra los acentos
}

/** Si el texto contiene todas las palabras buscadas, sin importar orden, acentos ni mayúsculas. */
export function matchesSearch(text: string, search: string) {
  const normalize = (value: string) => stripAccents(value).toLowerCase();
  const haystack = normalize(text);
  return normalize(search)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}
