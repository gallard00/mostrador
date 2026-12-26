// El servidor corre en UTC: sin la zona, una venta de las 22 saldría con fecha de mañana.
const timeZone = "America/Argentina/Buenos_Aires";
// Argentina no cambia la hora en verano.
const UTC_OFFSET = "-03:00";

const time = new Intl.DateTimeFormat("es-AR", { timeZone, timeStyle: "short", hourCycle: "h23" });
const weekday = new Intl.DateTimeFormat("es-AR", { timeZone, weekday: "short" });
const shortDay = new Intl.DateTimeFormat("es-AR", { timeZone, day: "numeric", month: "numeric" });

/** "18:45" */
export function formatTime(timestamp: string) {
  return time.format(new Date(timestamp));
}

/** "sáb 26/12 a las 18:45" */
export function formatDateTime(timestamp: string) {
  const date = new Date(timestamp);
  return `${weekday.format(date)} ${shortDay.format(date)} a las ${time.format(date)}`;
}

// Un día se guarda como texto, "2026-12-28", y no como Date: un Date es un instante, y el
// mismo instante cae en días distintos según la zona.

const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" });
const longDay = new Intl.DateTimeFormat("es-AR", {
  timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** El día en Buenos Aires de un momento: "2026-12-28" */
export function dayOf(timestamp: string) {
  return isoDay.format(new Date(timestamp));
}

export function today() {
  return isoDay.format(new Date());
}

/** Si un texto que llega por la URL o un formulario es un día que existe. */
export function isDay(text: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  // Un 31 de febrero no falla: Date lo corre al mes siguiente, y deja de coincidir.
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** addDays("2026-12-31", 1) → "2027-01-01" */
export function addDays(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** El momento en que son las `time` de ese día en Buenos Aires. */
export function toTimestamp(day: string, time: string) {
  return `${day}T${time}:00${UTC_OFFSET}`;
}

/** "lunes 28 de diciembre" */
export function formatDay(day: string) {
  return longDay.format(noonOf(day)).replace(",", "");
}

function noonOf(day: string) {
  return new Date(toTimestamp(day, "12:00"));
}

/** "28/12" */
export function formatShortDay(day: string) {
  return shortDay.format(noonOf(day));
}

/** "lun" */
export function formatWeekday(day: string) {
  return weekday.format(noonOf(day));
}

/** 90 → "1 h 30 min" */
export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(" ");
}
