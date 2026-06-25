// The bounded natural language compiler (PRD §3.3, §6). Plain text in the five
// buckets, a reviewed spec out. The model (here, a deterministic parser) compiles
// instructions into the structured spec, but can only target blocks that exist in
// the LIBRARY. An ask outside the library is refused in plain words, with the
// nearest thing it can do named. It never silently substitutes a different rule.

import { cashApplicationSpec, LIBRARY, validateSpec, specToLines } from "./spec.js";

// phrases that need a building block we do not have. Each carries an honest reply.
const UNSUPPORTED = [
  { re: /(machine learning|train a model|neural|let the (ai )?model|model (decides?|reads? .{0,30}decides?)|decides? .{0,30}match|learn(s|ing)? the pattern automatic|ai (will )?decide)/i,
    why: "let a model read each receipt and decide the match on its own", near: "deterministic operators (exact, tolerance, fuzzy, subset sum). The model only reads messy text, it never decides a match." },
  { re: /\b(regex|regular expression)\b/i,
    why: "match with a raw regular expression", near: "the fuzzy-text and reference-guided operators, which read invoice numbers out of narration safely." },
  { re: /\b(call (an )?api|external service|web ?hook|http)\b/i,
    why: "call an external service during matching", near: "nothing in the match path; integrations belong in write-back, which is a separate step." },
  { re: /\b(currency|forex|fx|convert.*(usd|eur|gbp))\b/i,
    why: "convert currency inside this rule", near: "an fxConvert transform, but it is not enabled for this single-currency demo. Tell me the rate source to switch it on." },
  { re: /\b(three[- ]?way|3[- ]?way|gst input|po match|purchase order)\b/i,
    why: "run a different reconciliation type (three-way or GST) here", near: "the same spine supports them, but this spec is bank cash application only. Author a new spec for that type." },
];

// parse a number after a keyword, e.g. "within 1 rupee" -> 1
function num(text, re) {
  const m = text.match(re);
  return m ? Number(m[1].replace(/,/g, "")) : null;
}

// instructions: { documents, fields, rules, cases, output } — five plain strings
export function compile(instructions) {
  const all = Object.values(instructions || {}).join("\n");
  const refusals = [];
  for (const u of UNSUPPORTED) {
    if (u.re.test(all)) {
      refusals.push(`You asked to ${u.why}. I cannot compile that to a safe rule. The nearest thing I can do is use ${u.near}`);
    }
  }

  // start from the known-good cash-app spec, then apply the few values the
  // instructions actually set. This keeps the compiler bounded.
  const spec = cashApplicationSpec();
  spec.status = "draft";
  spec.version = spec.version + 1;
  spec.createdAt = new Date().toISOString();
  spec.changeNote = "Compiled from natural language instructions.";

  const notes = [];

  const tol = num(instructions.rules || "", /within\s*₹?\s*([\d,]+)\s*(?:rupee|rs|inr|₹)?/i);
  if (tol != null) { spec.matchKeys[0].params.abs = tol; notes.push(`Amount tolerance set to ₹${tol}.`); }

  const days = num(instructions.rules || "", /within\s*(\d+)\s*days/i);
  if (days != null) { spec.matchKeys[1].params.days = days; notes.push(`Date window set to ${days} days.`); }

  const sim = num(instructions.rules || "", /(\d{2,3})\s*%\s*(?:name )?(?:similar|match)/i);
  if (sim != null) { spec.matchKeys[2].params.min = sim / 100; notes.push(`Name similarity floor set to ${sim}%.`); }

  const limit = num(instructions.output || instructions.cases || "", /(?:auto[- ]?clear|clear).*?₹?\s*([\d,]{4,})/i);
  if (limit != null) { spec.resolution.autoClear.valueLimit = limit; notes.push(`Auto-clear value limit set to ₹${limit.toLocaleString("en-IN")}.`); }

  // honesty: note which cases the instructions explicitly asked us to handle
  const caseText = (instructions.cases || "").toLowerCase();
  const covered = [];
  if (/short ?pay|tds|deduct/.test(caseText)) covered.push("short payment (TDS, discount, bank charge, unexplained)");
  if (/over ?pay|advance|on account/.test(caseText)) covered.push("overpayment / on-account advance");
  if (/many|multiple invoice|group|subset/.test(caseText)) covered.push("many-to-one via subset sum");
  if (/unidentif|unknown payer|cannot place/.test(caseText)) covered.push("unidentified cash");
  if (covered.length) notes.push(`Cases mapped to blocks: ${covered.join("; ")}.`);

  const validation = validateSpec(spec);

  return {
    spec,
    lines: specToLines(spec),
    refusals,
    notes,
    valid: validation.ok && refusals.length === 0,
    errors: validation.errors,
    library: LIBRARY,
  };
}
