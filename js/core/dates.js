// Local calendar days as 'YYYY-MM-DD' strings (the singer's own time zone).

export function dayString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parse(day) {
  const [y, m, d] = day.split('-').map(Number);
  return { y, m, d };
}

export function addDays(day, n) {
  const { y, m, d } = parse(day);
  return dayString(new Date(y, m - 1, d + n));
}

/** Whole days from a to b (b - a). */
export function daysBetween(a, b) {
  const p = parse(a);
  const q = parse(b);
  return Math.round((Date.UTC(q.y, q.m - 1, q.d) - Date.UTC(p.y, p.m - 1, p.d)) / 86400000);
}
