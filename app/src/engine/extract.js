// The model's run-time tasks (PRD §3.2, §15): reading messy text only, never
// deciding a match. In this demo these are deterministic stand-ins so the run is
// reproducible. In production each is a separate model call kept out of the match
// path. They are labelled in the UI as "AI read" so the line stays honest.

import { extractInvoiceTokens } from "./normalize.js";

// read a remittance advice (narration text or a PDF/email-like object) and return
// the invoices it names and the payer it claims.
export function readRemittance(remittance) {
  if (!remittance) return null;
  if (remittance.invoices) return { ...remittance, source: remittance.kind || "advice" };
  // narration-only: pull tokens
  return { invoices: extractInvoiceTokens(remittance.text || ""), payer: remittance.payer || null, source: "narration" };
}

// draft a short note that explains a break, or a query to send the customer.
export function draftBreakNote(result, shortPay) {
  const r = result.receipt;
  if (shortPay?.reason === "TDS") return `Customer withheld TDS of ₹${shortPay.residual ? shortPay.residual.toFixed(0) : ""} on UTR ${r.bankRef}. Knock off in full; chase TDS in Form 26AS. No query needed.`;
  if (shortPay?.reason === "Unexplained") return `Hi, we received ₹${r.amount.toLocaleString("en-IN")} against your account on ${r.txnDate}, ₹${shortPay.residual.toFixed(0)} short of the open invoices. Could you confirm the reason for the deduction so we can clear it?`;
  if (result.bucket === "overpay") return `Receipt ₹${r.amount.toLocaleString("en-IN")} exceeds open invoices. We have parked the surplus as an on-account advance against your next bill.`;
  if (result.bucket === "unidentified") return `We received ₹${r.amount.toLocaleString("en-IN")} (UTR ${r.bankRef}) but cannot place the payer. Please share the remittance advice so we can apply it.`;
  return `Receipt ${r.bankRef} reviewed.`;
}
