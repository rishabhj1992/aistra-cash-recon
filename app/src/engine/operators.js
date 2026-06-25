// The operator library (PRD §5.4). Each operator is a small, tested unit that
// returns { pass: boolean, score: 0..1, detail: string }. The compiler can only
// target operators defined here; an instruction that needs anything else is
// refused (PRD §3.3).
import { similarity } from "./fuzzy.js";
import { normName, normRef } from "./normalize.js";
import { daysBetween } from "../lib/format.js";

export const OPERATORS = {
  exact: {
    label: "Exact",
    desc: "values equal after normalizing",
    run: (a, b) => {
      const pass = normRef(a) === normRef(b) && a != null && b != null && normRef(a) !== "";
      return { pass, score: pass ? 1 : 0, detail: pass ? "exact" : `≠ (${a} vs ${b})` };
    },
  },
  numericTolerance: {
    label: "Numeric tolerance",
    desc: "equal within an absolute amount or percent",
    run: (a, b, p = { abs: 1, pct: 0 }) => {
      const diff = Math.abs(Number(a) - Number(b));
      const limit = Math.max(p.abs || 0, ((p.pct || 0) / 100) * Math.abs(Number(b)));
      const pass = diff <= limit + 1e-6;
      const score = pass ? Math.max(0.85, 1 - diff / (Math.abs(Number(b)) || 1)) : 0;
      return { pass, score, detail: pass ? (diff === 0 ? "exact amount" : `within ₹${diff.toFixed(2)}`) : `off by ₹${diff.toFixed(2)}` };
    },
  },
  dateWindow: {
    label: "Date window",
    desc: "within a set number of days",
    run: (a, b, p = { days: 30 }) => {
      const d = Math.abs(daysBetween(a, b));
      const pass = d <= (p.days ?? 30);
      const score = pass ? Math.max(0.7, 1 - d / ((p.days || 30) * 2)) : 0;
      return { pass, score, detail: pass ? `${d}d apart` : `${d}d apart, outside ${p.days}d` };
    },
  },
  fuzzyText: {
    label: "Fuzzy text",
    desc: "similar above a set score",
    run: (a, b, p = { min: 0.8 }) => {
      const s = similarity(normName(a), normName(b));
      const pass = s >= (p.min ?? 0.8);
      return { pass, score: s, detail: `${Math.round(s * 100)}% similar` };
    },
  },
  lte: {
    label: "≤",
    desc: "left at most right",
    run: (a, b) => {
      const pass = Number(a) <= Number(b) + 1e-6;
      return { pass, score: pass ? 1 : 0, detail: pass ? "within limit" : "over limit" };
    },
  },
  gte: {
    label: "≥",
    desc: "left at least right",
    run: (a, b) => {
      const pass = Number(a) >= Number(b) - 1e-6;
      return { pass, score: pass ? 1 : 0, detail: pass ? "meets floor" : "below floor" };
    },
  },
  range: {
    label: "Range",
    desc: "between two bounds",
    run: (a, _b, p = { low: 0, high: Infinity }) => {
      const pass = Number(a) >= p.low && Number(a) <= p.high;
      return { pass, score: pass ? 1 : 0, detail: pass ? "in range" : "out of range" };
    },
  },
};

export function runOperator(op, a, b, params) {
  const o = OPERATORS[op];
  if (!o) return { pass: false, score: 0, detail: `unknown operator: ${op}` };
  return o.run(a, b, params);
}
