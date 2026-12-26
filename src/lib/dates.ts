// El servidor corre en UTC: sin la zona, una venta de las 22 saldría con fecha de mañana.
const timeZone = "America/Argentina/Buenos_Aires";

const time = new Intl.DateTimeFormat("es-AR", { timeZone, timeStyle: "short", hourCycle: "h23" });
const weekday = new Intl.DateTimeFormat("es-AR", { timeZone, weekday: "short" });
const day = new Intl.DateTimeFormat("es-AR", { timeZone, day: "numeric", month: "numeric" });

/** "18:45" */
export function formatTime(timestamp: string) {
  return time.format(new Date(timestamp));
}

/** "sáb 26/12 a las 18:45" */
export function formatDateTime(timestamp: string) {
  const date = new Date(timestamp);
  return `${weekday.format(date)} ${day.format(date)} a las ${time.format(date)}`;
}
