// src/utils/datetime.js
// Timezone helpers for quiz start/end datetimes.

// datetime-local value (local wall-clock)  ->  MySQL UTC string
// e.g. "2026-06-21T16:00" (4 PM local) -> "2026-06-21 11:00:00" (UTC)
export const localInputToUTC = (local) => {
  if (!local) return null;
  return new Date(local).toISOString().slice(0, 19).replace('T', ' ');
};

// API datetime (UTC instant)  ->  datetime-local value (local wall-clock)
// e.g. "2026-06-21T11:00:00.000Z" -> "2026-06-21T16:00" (shows 4 PM)
export const utcToLocalInput = (utc) => {
  if (!utc) return '';
  const d = new Date(utc);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
