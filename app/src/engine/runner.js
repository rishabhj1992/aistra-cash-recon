// The deterministic runner (PRD §3.1, §8). Same input, same spec, same result,
// every time. No model in the match path. Takes the approved spec plus the sources
// and learned rules, and produces the full batch result the screens render.

import { creditsOnly, flagDuplicatesAndReversals } from "./normalize.js";
import { identifyPayer } from "./identify.js";
import { matchReceipt } from "./match.js";
import { classifyShortPay } from "./shortpay.js";
import { runBusinessRules, bucketReceipt, BUCKETS } from "./score.js";
import { readRemittance } from "./extract.js";
import { matchNarrationRule } from "./learning.js";

// sources: { statement:[], invoices:[], customers:[], remittances:{ [bankRef]: advice } }
// learned: { accountLinks, narrationRules }
export function runBatch(spec, sources, learned = { accountLinks: {}, narrationRules: [] }) {
  const { statement, invoices, customers, remittances = {} } = sources;

  // Step 1: extract + normalize, keep credits, flag dupes/reversals.
  // Duplicates and reversals are netted out here, not shown as new money (PRD §10.7).
  const flagged = flagDuplicatesAndReversals(statement);
  const netted = [];
  const nettedKeys = new Set();
  const acc = (l) => (l.counterpartyAccount || l.counterpartyHint || "").replace(/[^A-Za-z0-9]/g, "");

  for (const l of flagged.filter((x) => x.flag === "duplicate")) {
    netted.push({ ...l, note: "Duplicate credit, same payer, amount and date as an earlier line" });
    nettedKeys.add(l.bankRef);
  }
  // a reversal debit cancels its original credit: net BOTH, so the money is not
  // counted as either a live receipt or new money.
  for (const rev of flagged.filter((x) => x.flag === "reversal")) {
    netted.push({ ...rev, note: "Reversal of an earlier credit (bounced or returned)" });
    nettedKeys.add(rev.bankRef);
    const original = flagged.find((c) => c.direction === "credit" && !nettedKeys.has(c.bankRef) && acc(c) === acc(rev) && Math.abs(c.amount - rev.amount) < 0.01);
    if (original) {
      netted.push({ ...original, flag: "reversed", note: `Original credit reversed by ${rev.bankRef}, netted out` });
      nettedKeys.add(original.bankRef);
    }
  }
  const receipts = creditsOnly(flagged).filter((l) => !nettedKeys.has(l.bankRef));

  // working copy of invoice open balances, so partial application is visible
  const invPool = invoices.map((i) => ({ ...i }));

  const results = receipts.map((receipt, idx) => {
    // Step 2: identify payer (account -> name -> remittance)
    const advice = readRemittance(remittances[receipt.bankRef]);
    const identity = identifyPayer(receipt, customers, learned.accountLinks, advice);

    if (!identity.customer) {
      const r = baseResult(receipt, idx, { bucket: "unidentified", confidence: identity.confidence, reason: "Payer not identified" }, { identity, remittance: advice });
      return r;
    }

    // Step 3: pull candidate invoices for the customer (+ group members)
    const groupIds = new Set([identity.customer.id, ...(identity.customer.groupMembers || [])]);
    const candidates = invPool.filter((inv) => groupIds.has(inv.customerId) && inv.openAmount > 0);

    // Step 4: match in layers. Snapshot the matched invoices (and candidate
    // groups) so later pool mutation does not rewrite the open amounts we showed.
    const match = matchReceipt(receipt, candidates, spec, advice);
    match.invoices = (match.invoices || []).map((i) => ({ ...i }));
    if (match.candidates) match.candidates = match.candidates.map((g) => ({ ...g, invoices: g.invoices.map((i) => ({ ...i })) }));

    // Step 5: short pay classification + business rules + bucket
    let shortPay = match.invoices.length ? classifyShortPay(receipt, match.invoices, spec, identity.customer) : null;
    const rules = runBusinessRules(receipt, match.invoices, spec, identity.customer);

    // The learning loop (PRD §11): if the narration matches a rule a person tagged
    // earlier, the tool stops asking. An unexplained short pay with a learned reason
    // clears in full, booking the gap to the learned account.
    const learnedRule = matchNarrationRule(learned, receipt.narration);
    if (learnedRule && shortPay && !shortPay.clearsFull) {
      const invTotal = match.invoices.reduce((s, i) => s + i.openAmount, 0);
      const gap = shortPay.residual;
      shortPay = {
        reason: "Learned", learnedLabel: learnedRule.label, clearsFull: true, residual: 0,
        posting: `Cleared by a learned rule: ${learnedRule.label}.`,
        detail: `Narration matches the learned pattern "${learnedRule.pattern}", so the ₹${gap.toFixed(2)} gap is booked to ${learnedRule.label}.`,
        bookings: [
          { account: "Bank — incoming receipt", dc: "Dr", amount: receipt.amount, ref: receipt.bankRef },
          { account: learnedRule.label, dc: "Dr", amount: gap, ref: "learned rule" },
          { account: `Trade receivables — ${identity.customer.name}`, dc: "Cr", amount: invTotal, ref: match.invoices.map((i) => i.invoiceNumber).join(", ") },
        ],
      };
    }

    const placing = bucketReceipt({ receipt, identity, match, shortPay, spec });

    // apply to the working pool so a later receipt sees the reduced open balance
    if (placing.bucket === "autoMatched" || placing.bucket === "shortPay" || placing.bucket === "overpay") {
      applyToPool(invPool, match.invoices, receipt.amount, shortPay);
    }

    return baseResult(receipt, idx, placing, { identity, match, shortPay, rules, remittance: advice, learnedRule });
  });

  // Unmatched on the invoice side: open invoices with no receipt, shown for context
  const touched = new Set(results.flatMap((r) => (r.match?.invoices || []).map((i) => i.id)));
  const openLeft = invPool.filter((i) => i.openAmount > 0 && !touched.has(i.id));

  return {
    ranAt: new Date().toISOString(),
    specVersion: spec.version,
    specName: spec.name,
    results,
    netted,
    openInvoicesUnmatched: openLeft,
    summary: summarize(results, openLeft, netted),
  };
}

function applyToPool(pool, invoices, cash, shortPay) {
  if (shortPay && !shortPay.clearsFull) {
    // pro-rata part application
    const total = invoices.reduce((s, i) => s + i.openAmount, 0);
    for (const inv of invoices) {
      const ref = pool.find((p) => p.id === inv.id);
      if (ref) ref.openAmount = +(ref.openAmount - (inv.openAmount / total) * cash).toFixed(2);
    }
  } else {
    for (const inv of invoices) {
      const ref = pool.find((p) => p.id === inv.id);
      if (ref) ref.openAmount = 0;
    }
  }
}

function baseResult(receipt, idx, placing, extra) {
  return {
    id: `R${String(idx + 1).padStart(3, "0")}`,
    receipt,
    bucket: placing.bucket,
    confidence: placing.confidence,
    reason: placing.reason,
    bucketMeta: BUCKETS[placing.bucket],
    cleared: placing.bucket === "autoMatched",
    status: placing.bucket === "autoMatched" ? "Cleared" : "Open",
    ...extra,
  };
}

function summarize(results, openLeft, netted = []) {
  const by = {};
  let totalValue = 0;
  for (const k of Object.keys(BUCKETS)) by[k] = { count: 0, value: 0 };
  for (const r of results) {
    by[r.bucket].count++;
    by[r.bucket].value += r.receipt.amount;
    totalValue += r.receipt.amount;
  }
  const auto = by.autoMatched.count;
  const total = results.length;
  return {
    by,
    totalCount: total,
    totalValue,
    stpRate: total ? auto / total : 0,
    autoValue: by.autoMatched.value,
    breakCount: total - auto,
    breakValue: totalValue - by.autoMatched.value,
    nettedCount: netted.length,
    // value of credits removed (duplicates + reversed originals); the reversing
    // debit is the cancel, not money, so it is not added here.
    nettedValue: netted.filter((n) => n.flag === "duplicate" || n.flag === "reversed").reduce((s, n) => s + (n.amount || 0), 0),
    openInvoiceCount: openLeft.length,
    openInvoiceValue: openLeft.reduce((s, i) => s + i.openAmount, 0),
  };
}
