/** Las mismas palabras que rechaza la base en `organizations_slug_reserved`. */
const RESERVED_SLUGS = ["admin", "api", "login", "www", "app", "auth", "icons"];

export const SLUG_MAX_LENGTH = 50;
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** "Peluquería Ñandú" → "peluqueria-nandu" */
export function slugify(name: string) {
  return name
    .normalize("NFD") // separa cada letra de su acento…
    .replace(/\p{Diacritic}/gu, "") // …y borra los acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/^-+|-+$/g, "");
}

export function isValidSlug(slug: string) {
  return slug.length <= SLUG_MAX_LENGTH && SLUG_PATTERN.test(slug);
}

export function isReservedSlug(slug: string) {
  return RESERVED_SLUGS.includes(slug);
}
