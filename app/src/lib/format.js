// Formatting helpers. Numbers are the product: tabular, Indian digit grouping,
// lakh/crore for large rupee values, never NaN. See design-CLAUDE.md number rules.

// Indian digit grouping: 1,11,343 not 111,343. Negatives in brackets.
export function inrGroup(n, dp = 0) {
  if (n == null || !isFinite(n)) return "—";
  const neg = n < 0;
  const fixed = Math.abs(n).toFixed(dp);
  const [intPart, frac] = fixed.split(".");
  let out;
  if (intPart.length <= 3) out = intPart;
  else {
    const last3 = intPart.slice(-3);
    let rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    out = rest + "," + last3;
  }
  if (frac) out += "." + frac;
  return neg ? "(" + out + ")" : out;
}

// Full rupee with symbol and Indian grouping, exact to two paise where present.
export function fmtMoney(n, dp = 2) {
  if (n == null || !isFinite(n)) return "—";
  return "₹" + inrGroup(n, dp);
}

// Rupee, no decimals, for clean table money.
export const fmtRupee = (n) => (n == null || !isFinite(n)) ? "—" : "₹" + inrGroup(n, 0);

// Auto compact: crore above 1cr, lakh above 1L, else grouped rupees. For KPIs/axes.
export function fmtCompact(n) {
  if (n == null || !isFinite(n)) return "—";
  const abs = Math.abs(n);
  const neg = n < 0;
  let body;
  if (abs >= 1e7) body = (abs / 1e7).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " Cr";
  else if (abs >= 1e5) body = (abs / 1e5).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " L";
  else return "₹" + inrGroup(n, 0);
  return (neg ? "(₹" : "₹") + body + (neg ? ")" : "");
}

export const fmtInt = (n) => (n == null || !isFinite(n)) ? "—" : Math.round(n).toLocaleString("en-IN");
export const fmtPct = (n, dp = 1) => (n == null || !isFinite(n)) ? "n/a" : `${Number(n).toFixed(dp)}%`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(d) {
  if (!d) return "—";
  const dt = typeof d === "string" ? new Date(d) : d;
  if (isNaN(dt)) return "—";
  return `${dt.getDate()} ${MONTHS[dt.getMonth()]} ${dt.getFullYear()}`;
}
export function fmtDateShort(d) {
  if (!d) return "—";
  const dt = typeof d === "string" ? new Date(d) : d;
  if (isNaN(dt)) return "—";
  return `${String(dt.getDate()).padStart(2, "0")} ${MONTHS[dt.getMonth()]}`;
}
export function fmtDateTime(d) {
  if (!d) return "—";
  const dt = typeof d === "string" ? new Date(d) : d;
  if (isNaN(dt)) return "—";
  const hh = String(dt.getHours()).padStart(2, "0");
  const mm = String(dt.getMinutes()).padStart(2, "0");
  return `${fmtDateShort(dt)} ${hh}:${mm}`;
}

// days between two ISO dates / Date objects
export function daysBetween(a, b) {
  const da = typeof a === "string" ? new Date(a) : a;
  const db = typeof b === "string" ? new Date(b) : b;
  return Math.round((db - da) / 86400000);
}

// confidence 0..1 -> label + colour token
export function confLabel(c) {
  if (c >= 0.9) return { label: "High", tone: "success", color: "var(--success)" };
  if (c >= 0.7) return { label: "Medium", tone: "warning", color: "var(--warning)" };
  return { label: "Low", tone: "danger", color: "var(--danger)" };
}
