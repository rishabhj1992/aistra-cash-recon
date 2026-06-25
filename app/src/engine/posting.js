// Write back to the ERP (PRD §13). Live posting is out of scope; the dummy must be
// realistic. Build the exact payload: the clearing entry, the invoices knocked off,
// the residual treatment, and the resulting open balances. The switch to live later
// swaps the endpoint for the same payload.

export function buildPosting(result, customer, spec) {
  const { receipt, match, shortPay } = result;
  const invoices = match?.invoices || [];
  const custName = customer?.name || "Customer";
  let lines;

  if (shortPay && shortPay.bookings) {
    // the short-pay classifier already produced a full, balanced double entry
    lines = shortPay.bookings.map((b) => ({ account: b.account, dc: b.dc, amount: b.amount, ref: b.ref || custName }));
  } else {
    // clean clearing (and overpayment): debit bank, credit receivables, park surplus
    const applied = Math.min(receipt.amount, invoices.reduce((s, i) => s + i.openAmount, 0));
    lines = [{ account: "Bank — incoming receipt", dc: "Dr", amount: receipt.amount, ref: receipt.bankRef }];
    lines.push({ account: `Trade receivables — ${custName}`, dc: "Cr", amount: applied, ref: invoices.map((i) => i.invoiceNumber).join(", ") || "On account" });
    const over = +(receipt.amount - applied).toFixed(2);
    if (over > 1) lines.push({ account: `Customer advances — ${custName}`, dc: "Cr", amount: over, ref: "On account" });
  }

  // knock-offs: each invoice and its resulting open balance
  const knockOffs = invoices.map((inv) => {
    const applied = shortPay && !shortPay.clearsFull ? proRata(inv, invoices, receipt.amount) : inv.openAmount;
    return {
      invoiceNumber: inv.invoiceNumber,
      gross: inv.grossAmount,
      wasOpen: inv.openAmount,
      applied,
      nowOpen: Math.max(0, +(inv.openAmount - applied).toFixed(2)),
      tds: shortPay?.reason === "TDS" ? +((inv.grossAmount * (inv.tdsRate || 0)) / 100).toFixed(2) : 0,
    };
  });

  const residual = shortPay?.residual || 0;
  const drTotal = lines.filter((l) => l.dc === "Dr").reduce((s, l) => s + l.amount, 0);
  const crTotal = lines.filter((l) => l.dc === "Cr").reduce((s, l) => s + l.amount, 0);

  return {
    docType: spec.output.postingType,
    valueDate: receipt.txnDate,
    customer: custName,
    narration: receipt.narration,
    lines,
    knockOffs,
    residual,
    drTotal: +drTotal.toFixed(2),
    crTotal: +crTotal.toFixed(2),
    balanced: Math.abs(drTotal - crTotal) < 0.01,
  };
}

function proRata(inv, invoices, cash) {
  const total = invoices.reduce((s, i) => s + i.openAmount, 0);
  return +(inv.openAmount / total * cash).toFixed(2);
}
