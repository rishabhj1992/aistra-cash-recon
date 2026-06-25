// Step 5 (PRD §8.5): score and bucket. Give each result a confidence number, run
// the spec's business rules as pass/fail, then place the receipt in one bucket.

import { runOperator } from "./operators.js";

export const BUCKETS = {
  autoMatched: { label: "Auto matched", tone: "success", desc: "High confidence, within the auto-clear limit, cleared with no human touch." },
  needsReview: { label: "Needs review", tone: "warning", desc: "A match found, but confidence or value needs a person." },
  shortPay: { label: "Short payment", tone: "warning", desc: "Match found, receipt less than the matched invoices, with a gap to explain." },
  overpay: { label: "Overpayment", tone: "info", desc: "Receipt more than the matched invoices; the extra is an advance." },
  unmatchedBank: { label: "Unmatched receipt", tone: "danger", desc: "A receipt with no invoice found." },
  unidentified: { label: "Unidentified cash", tone: "danger", desc: "The payer could not be worked out." },
};

// run the spec's match keys against the chosen invoice set as business rules
export function runBusinessRules(receipt, invoices, spec, customer) {
  const total = invoices.reduce((s, i) => s + i.openAmount, 0);
  const rules = [];
  for (const k of spec.matchKeys) {
    let r, name;
    if (k.left === "bank.amount") {
      r = runOperator(k.op, receipt.amount, total, k.params);
      name = `Receipt within ₹${k.params.abs} of matched invoices`;
    } else if (k.left === "bank.txnDate") {
      const inv = invoices[0];
      r = inv ? runOperator(k.op, receipt.txnDate, inv.invoiceDate, k.params) : { pass: true, score: 1, detail: "no invoice" };
      name = `Receipt within ${k.params.days} days of invoice`;
    } else if (k.left === "bank.counterpartyHint") {
      r = runOperator(k.op, receipt.counterpartyHint, customer?.name || "", k.params);
      name = `Payer name matches customer`;
    } else {
      r = { pass: true, score: 1, detail: "" };
      name = k.left;
    }
    rules.push({ name, op: k.op, pass: r.pass, detail: r.detail });
  }
  return rules;
}

// final bucket + confidence given the match result, identity, and short-pay outcome
export function bucketReceipt({ receipt, identity, match, shortPay, spec }) {
  const ac = spec.resolution.autoClear;

  if (!identity.customer) {
    return { bucket: "unidentified", confidence: identity.confidence, reason: "Payer not identified" };
  }
  if (!match || !match.invoices.length || match.score < 0.3) {
    return { bucket: "unmatchedBank", confidence: match ? match.score : 0, reason: "No invoice found for this receipt" };
  }

  // A payer known only by a fuzzy name (not a bank account, learned link, or
  // remittance) is never auto-cleared. You confirm who paid before posting cash.
  const identityStrong = identity.confidence >= 0.95;

  const invTotal = match.invoices.reduce((s, i) => s + i.openAmount, 0);
  const diff = receipt.amount - invTotal; // +ve = overpaid, -ve = short

  if (diff > 1) {
    return { bucket: "overpay", confidence: match.score, reason: `Receipt exceeds invoices by ₹${diff.toFixed(2)}` };
  }
  if (shortPay) {
    // a fully clearing short pay (TDS/discount/charge) can still auto-clear if high conf
    const conf = Math.min(0.99, match.score * identity.confidence);
    if (shortPay.clearsFull && identityStrong && conf >= ac.minConfidence && receipt.amount <= ac.valueLimit) {
      return { bucket: "autoMatched", confidence: conf, reason: `Cleared with ${shortPay.reason} adjustment` };
    }
    return { bucket: "shortPay", confidence: conf, reason: `${shortPay.reason} short payment` };
  }

  // clean match. Auto-clear if confident and within the value limit. Identity
  // certainty directly scales confidence: a name-only match cannot auto-clear.
  const conf = Math.min(0.99, match.score * identity.confidence);
  if (ac.enabled && identityStrong && conf >= ac.minConfidence && receipt.amount <= ac.valueLimit) {
    return { bucket: "autoMatched", confidence: conf, reason: "Clean match within limits" };
  }
  const why = !identityStrong ? "Payer identified by name only, needs a person to confirm"
    : conf < ac.minConfidence ? "Confidence below auto-clear" : "Value above auto-clear limit";
  return { bucket: "needsReview", confidence: conf, reason: why };
}
