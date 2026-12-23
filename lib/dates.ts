const pad = (n: number) => String(n).padStart(2, "0");

/** Local (device) date as YYYY-MM-DD. */
export function todayISO(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function thisMonth(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}
/** First day and last day to include for a month (stops at today for the running month). */
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  const first = `${month}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  let last = `${month}-${pad(lastDay)}`;
  const today = todayISO();
  if (today.slice(0, 7) === month) last = today;
  return { first, last };
}
export function daysBetween(first: string, last: string) {
  const out: string[] = [];
  const d = new Date(first + "T00:00:00");
  const end = new Date(last + "T00:00:00");
  while (d <= end) {
    out.push(todayISO(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}
export function prettyDate(iso: string) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
}
export function monthLabel(month: string) {
  const d = new Date(month + "-01T00:00:00");
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}
