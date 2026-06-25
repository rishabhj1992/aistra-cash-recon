// Step 4 of the pipeline (PRD §8.4): match in layers, cheapest and surest first,
// stop as soon as a layer gives a confident result. Returns the winning layer's
// result plus a trace of every layer tried (shown in the break workspace).
import { runOperator } from "./operators.js";
import { subsetSum } from "./subsetSum.js";
import { normRef, extractInvoiceTokens } from "./normalize.js";
import { similarity } from "./fuzzy.js";

// candidates: open invoices already filtered to the identified customer + group.
// remittance: optional { invoices:[numbers], payer }
export function matchReceipt(receipt, candidates, spec, remittance) {
  const trace = [];
  const amtKey = spec.matchKeys.find((k) => k.op === "numericTolerance") || { params: { abs: 1 } };
  const dateKey = spec.matchKeys.find((k) => k.op === "dateWindow") || { params: { days: 75 } };
  const tolAbs = amtKey.params.abs ?? 1;
  const tolPct = amtKey.params.pct ?? 0;

  // Layer 1: single open invoice. Exact within tolerance is the surest hit. If
  // nothing is exact, accept the closest single invoice inside a short-pay /
  // overpay band, so a deliberate deduction (TDS, discount, charge) still finds
  // its invoice; the gap is classified later, never guessed here.
  const band = 0.15; // receipt may sit up to 15% below/above a single invoice
  let hit = null;
  let exact = null, near = null;
  for (const inv of candidates) {
    const a = runOperator("numericTolerance", receipt.amount, inv.openAmount, { abs: tolAbs, pct: tolPct });
    if (a.pass) {
      const d = runOperator("dateWindow", receipt.txnDate, inv.invoiceDate, dateKey.params);
      exact = { layer: "Exact one-to-one", invoices: [inv], score: 0.98 * a.score * (d.pass ? 1 : 0.9), detail: `Receipt = invoice ${inv.invoiceNumber} ${a.detail}` };
      break;
    }
    const ratio = receipt.amount / inv.openAmount;
    if (ratio >= 1 - band && ratio <= 1 + band) {
      const closeness = 1 - Math.abs(receipt.amount - inv.openAmount) / inv.openAmount;
      if (!near || closeness > near._c) near = { _c: closeness, layer: "Single invoice (amount differs)", invoices: [inv], score: 0.9, detail: `Receipt ≈ invoice ${inv.invoiceNumber}, differs by ₹${Math.abs(receipt.amount - inv.openAmount).toFixed(2)}` };
    }
  }
  hit = exact || near;
  trace.push({ layer: "Exact one-to-one", fired: !!hit, note: hit ? hit.detail : "No single invoice equals or is close to the receipt" });
  if (hit) return finish(hit, trace, candidates, receipt);

  // Layer 2: remittance-guided. The remittance names the invoices; match to those.
  if (remittance && remittance.invoices?.length) {
    const named = candidates.filter((inv) => remittance.invoices.some((rn) => normRef(rn) === normRef(inv.invoiceNumber)));
    if (named.length) {
      const total = named.reduce((s, i) => s + i.openAmount, 0);
      const a = runOperator("numericTolerance", receipt.amount, total, { abs: tolAbs, pct: 0.5 });
      hit = { layer: "Remittance-guided", invoices: named, score: a.pass ? 0.96 : 0.8, detail: `Remittance names ${named.map((i) => i.invoiceNumber).join(", ")}` };
      trace.push({ layer: "Remittance-guided", fired: true, note: hit.detail });
      return finish(hit, trace, candidates, receipt);
    }
  }
  trace.push({ layer: "Remittance-guided", fired: false, note: remittance ? "Named invoices not in the open set" : "No remittance advice" });

  // Layer 3: reference-guided. Invoice numbers in the narration point to invoices.
  const refTokens = extractInvoiceTokens(receipt.narration);
  if (refTokens.length) {
    const ref = candidates.filter((inv) => refTokens.some((t) => normRef(inv.invoiceNumber).endsWith(normRef(t))));
    if (ref.length) {
      const total = ref.reduce((s, i) => s + i.openAmount, 0);
      const a = runOperator("numericTolerance", receipt.amount, total, { abs: tolAbs, pct: 1 });
      hit = { layer: "Reference-guided", invoices: ref, score: a.pass ? 0.93 : 0.78, detail: `Narration cites ${ref.map((i) => i.invoiceNumber).join(", ")}` };
      trace.push({ layer: "Reference-guided", fired: true, note: hit.detail });
      return finish(hit, trace, candidates, receipt);
    }
  }
  trace.push({ layer: "Reference-guided", fired: false, note: refTokens.length ? "Cited numbers not open" : "No invoice numbers in narration" });

  // Layer 4: bounded subset sum for the many-to-one case.
  const groups = subsetSum(candidates, receipt.amount, { tolAbs, tolPct, maxGroup: 4 });
  if (groups.length) {
    const g = groups[0];
    hit = { layer: "Subset sum (many-to-one)", invoices: g.invoices, score: g.score, detail: `${g.invoices.length} invoices total ₹${g.total.toFixed(2)} (off ₹${g.diff.toFixed(2)})`, candidates: groups };
    trace.push({ layer: "Subset sum (many-to-one)", fired: true, note: `${groups.length} candidate group(s); best ${g.invoices.map((i) => i.invoiceNumber).join("+")}` });
    return finish(hit, trace, candidates, receipt);
  }
  trace.push({ layer: "Subset sum (many-to-one)", fired: false, note: "No set of open invoices totals the receipt within tolerance" });

  // Layer 5: fuzzy last resort, always low confidence. Closest single invoice.
  let fuzzyBest = null;
  for (const inv of candidates) {
    const closeness = 1 - Math.min(1, Math.abs(receipt.amount - inv.openAmount) / (receipt.amount || 1));
    const nameSim = similarity(receipt.narration || "", inv.invoiceNumber || "");
    const s = Math.max(closeness * 0.6, nameSim * 0.5);
    if (!fuzzyBest || s > fuzzyBest.score) fuzzyBest = { invoices: [inv], score: Math.min(0.6, s), detail: `Closest open invoice ${inv.invoiceNumber}` };
  }
  if (fuzzyBest && fuzzyBest.score > 0.3) {
    hit = { layer: "Fuzzy (last resort)", ...fuzzyBest };
    trace.push({ layer: "Fuzzy (last resort)", fired: true, note: hit.detail });
    return finish(hit, trace, candidates, receipt);
  }
  trace.push({ layer: "Fuzzy (last resort)", fired: false, note: "Nothing close enough" });

  return { layer: "No match", invoices: [], score: 0, detail: "No invoice found", trace };
}

function finish(hit, trace, candidates, receipt) {
  return { ...hit, trace };
}
