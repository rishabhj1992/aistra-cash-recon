// Step 2 of the pipeline (PRD §8.2): work out who paid, in order.
// 1) originating bank account against the master (incl. learned links)
// 2) name/reference from the narration, fuzzy against the master
// 3) payer details in a remittance advice
// 4) else unidentified.
import { similarity } from "./fuzzy.js";
import { normName, accountTail } from "./normalize.js";

export function identifyPayer(receipt, customers, learnedLinks = {}, remittance = null) {
  // 1) by bank account (master accounts + learned links)
  const tail = accountTail(receipt.counterpartyAccount);
  if (tail) {
    if (learnedLinks[tail]) {
      const c = customers.find((c) => c.id === learnedLinks[tail]);
      if (c) return { customer: c, method: "Learned account link", confidence: 0.99, evidence: `A/c …${tail} linked to ${c.name} (learned)` };
    }
    for (const c of customers) {
      if ((c.bankAccounts || []).some((a) => accountTail(a) === tail)) {
        return { customer: c, method: "Bank account in master", confidence: 0.98, evidence: `A/c …${tail} is ${c.name}` };
      }
    }
  }

  // 2) by name in narration / remitter hint, fuzzy against master (and variants)
  const hint = receipt.counterpartyHint || "";
  let best = null;
  for (const c of customers) {
    const names = [c.name, ...(c.nameVariants || [])];
    for (const nm of names) {
      const s = similarity(normName(hint), normName(nm));
      if (!best || s > best.confidence) best = { customer: c, method: "Name in narration", confidence: s, evidence: `"${hint}" ≈ ${nm} (${Math.round(s * 100)}%)` };
    }
  }
  if (best && best.confidence >= 0.82) return best;

  // 3) remittance payer
  if (remittance && remittance.payer) {
    for (const c of customers) {
      const s = similarity(normName(remittance.payer), normName(c.name));
      if (s >= 0.85) return { customer: c, method: "Remittance payer", confidence: 0.9, evidence: `Remittance names ${remittance.payer}` };
    }
  }

  // 4) unidentified, but keep the best weak guess for the research view
  return { customer: null, method: "Unidentified", confidence: best ? best.confidence : 0, evidence: best ? `Closest is ${best.customer.name} at ${Math.round(best.confidence * 100)}%, below the 82% bar` : "No name, account, or remittance match" };
}
