// Short payment, handled properly (PRD §9). A short pay is a match with a gap to
// explain, not a failed match. Classify the cause, then post by cause.
//
// Bookings are a full, balanced double entry: each line carries an explicit Dr/Cr
// and a positive amount, and Dr total equals Cr total. The receipt is a debit to
// bank; the matched invoices are a credit to trade receivables; the gap is a debit
// to the cause account (TDS receivable, discount allowed, bank charges). Posting
// renders these lines as-is, so the journal always balances.

const cr = (account, amount, ref) => ({ account, dc: "Cr", amount, ref });
const dr = (account, amount, ref) => ({ account, dc: "Dr", amount, ref });

// matchedInvoices total > receipt -> a gap. Classify it.
// returns { reason, posting, detail, bookings, residual, clearsFull }
export function classifyShortPay(receipt, matchedInvoices, spec, customer) {
  const invTotal = matchedInvoices.reduce((s, i) => s + i.openAmount, 0);
  const gap = +(invTotal - receipt.amount).toFixed(2);
  if (gap <= 0.01) return null;

  const cfg = spec.resolution.shortPay;
  const gapPct = (gap / invTotal) * 100;
  const custName = customer?.name || "Customer";
  const bankLeg = dr("Bank — incoming receipt", receipt.amount, receipt.bankRef);
  const recvLeg = cr(`Trade receivables — ${custName}`, invTotal, matchedInvoices.map((i) => i.invoiceNumber).join(", "));

  // TDS: the gap is the tax the customer withheld. Compare to the invoice TDS rate.
  const tdsRate = matchedInvoices[0]?.tdsRate ?? customer?.tdsRate ?? 0;
  if (cfg.tdsCheck && tdsRate > 0) {
    const expectedTds = matchedInvoices.reduce((s, i) => s + (i.grossAmount * (i.tdsRate ?? tdsRate)) / 100, 0);
    if (Math.abs(expectedTds - gap) <= Math.max(2, (cfg.tdsTolerancePct / 100) * invTotal)) {
      return {
        reason: "TDS",
        posting: "Knock off the invoices in full. Book TDS receivable to chase against Form 26AS.",
        detail: `Gap ₹${fmt(gap)} ≈ TDS at ${tdsRate}% (expected ₹${fmt(expectedTds)}).`,
        bookings: [bankLeg, dr("TDS receivable (Form 26AS)", gap), recvLeg],
        residual: 0, clearsFull: true, tds: gap,
      };
    }
  }

  // Early-payment discount the customer is entitled to per terms (days from invoice).
  if (cfg.discountCheck && customer?.discountPct) {
    const expectedDisc = (invTotal * customer.discountPct) / 100;
    const within = matchedInvoices.every((i) => daysFromInvoice(receipt.txnDate, i.invoiceDate) <= (customer.discountDays ?? 15));
    if (within && Math.abs(expectedDisc - gap) <= Math.max(2, 0.3 / 100 * invTotal)) {
      return {
        reason: "Discount",
        posting: "Knock off in full. Book the early-payment discount.",
        detail: `Gap ₹${fmt(gap)} ≈ ${customer.discountPct}% early-payment discount, paid within ${customer.discountDays ?? 15} days of invoice.`,
        bookings: [bankLeg, dr("Discount allowed", gap), recvLeg],
        residual: 0, clearsFull: true,
      };
    }
  }

  // A small unexplained gap is a bank charge: bounded by both an absolute cap and a
  // low percentage, so a tiny charge on a huge receipt is not silently written off.
  if (gap <= cfg.bankChargeMax && gapPct <= (cfg.bankChargePctMax ?? 1)) {
    return {
      reason: "BankCharge",
      posting: "Knock off in full. Book the bank charge.",
      detail: `Small gap ₹${fmt(gap)} (${gapPct.toFixed(2)}%) treated as a bank charge.`,
      bookings: [bankLeg, dr("Bank charges", gap), recvLeg],
      residual: 0, clearsFull: true,
    };
  }

  // Unexplained: apply the cash in part, leave the invoice part open, raise a
  // deduction item with a reason code and an owner.
  return {
    reason: "Unexplained",
    posting: "Apply the cash in part. Leave the invoice part open. Raise a deduction item with an owner.",
    detail: `Unexplained gap ₹${fmt(gap)} (${gapPct.toFixed(2)}%). Part-applied; ₹${fmt(gap)} stays open.`,
    bookings: [bankLeg, cr(`Trade receivables — ${custName} (part)`, receipt.amount, matchedInvoices.map((i) => i.invoiceNumber).join(", "))],
    residual: gap, clearsFull: false,
  };
}

function daysFromInvoice(receiptDate, invoiceDate) {
  return Math.round((new Date(receiptDate) - new Date(invoiceDate)) / 86400000);
}
function fmt(n) { return Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
