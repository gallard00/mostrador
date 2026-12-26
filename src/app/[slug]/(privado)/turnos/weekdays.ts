/** `key` es el nombre de sus campos en el formulario; `weekday`, el número que usa la base. */
export const WEEKDAYS = [
  { key: "day1", weekday: 1, label: "Lunes" },
  { key: "day2", weekday: 2, label: "Martes" },
  { key: "day3", weekday: 3, label: "Miércoles" },
  { key: "day4", weekday: 4, label: "Jueves" },
  { key: "day5", weekday: 5, label: "Viernes" },
  { key: "day6", weekday: 6, label: "Sábado" },
  { key: "day7", weekday: 7, label: "Domingo" },
] as const;

export type DayKey = (typeof WEEKDAYS)[number]["key"];

/** Lo que se atiende en un día. El segundo tramo es para el que corta al mediodía. */
export type DayHours = {
  opens_at: string;
  closes_at: string;
  reopens_at: string | null;
  recloses_at: string | null;
};
