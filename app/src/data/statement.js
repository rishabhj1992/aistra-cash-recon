// A bank statement upload (PRD §7.1). HDFC current account, June 2026. Columns are
// the bank's own; the spec mapping turns them into standard fields. Credits are
// receipts. One duplicate credit and one reversal debit are in here on purpose, to
// be netted, not shown as new money (PRD §10.7).

export const BANK_ACCOUNT = { bank: "HDFC Bank", number: "00060123456789", label: "HDFC current 04412", currency: "INR" };

export const STATEMENT = [
  // 1. Reliance — exact one-to-one against INV-2001.
  { id: "B01", txnDate: "2026-06-10", valueDate: "2026-06-10", amount: 118000, direction: "credit",
    counterpartyHint: "RELIANCE INDUSTRIES LTD", counterpartyAccount: "50100247700123",
    narration: "NEFT CR RELIANCE INDUSTRIES LTD PAYMENT", bankRef: "HDFCN26061001" },

  // 2. Reliance — clears the part-open older invoice INV-1990 (carry forward).
  { id: "B02", txnDate: "2026-06-11", valueDate: "2026-06-11", amount: 80000, direction: "credit",
    counterpartyHint: "RELIANCE INDUSTRIES LTD", counterpartyAccount: "50100247700123",
    narration: "RTGS RELIANCE INDS LTD BAL PAYMENT APR", bankRef: "HDFCN26061102" },

  // 3. Reliance — short pay on INV-2002 with no stated reason (unexplained deduction).
  { id: "B03", txnDate: "2026-06-12", valueDate: "2026-06-12", amount: 108000, direction: "credit",
    counterpartyHint: "RELIANCE INDUSTRIES LTD", counterpartyAccount: "50100247700123",
    narration: "NEFT RELIANCE INDS PART PAYMENT", bankRef: "HDFCN26061203" },

  // 4. Aarti — one receipt covering three invoices (subset sum, many-to-one).
  { id: "B04", txnDate: "2026-06-10", valueDate: "2026-06-10", amount: 175000, direction: "credit",
    counterpartyHint: "AARTI INDUSTRIES LTD", counterpartyAccount: "91200056788011",
    narration: "RTGS AARTI INDUSTRIES MULTIPLE BILLS", bankRef: "HDFCN26061004" },

  // 5. Pidilite — early-payment discount short pay, above the auto-clear limit.
  { id: "B05", txnDate: "2026-06-09", valueDate: "2026-06-09", amount: 245000, direction: "credit",
    counterpartyHint: "PIDILITE INDUSTRIES", counterpartyAccount: "00112233445566",
    narration: "NEFT PIDILITE INDS LESS 2 PCT EARLY PAY", bankRef: "HDFCN26060905" },

  // 6. UPL — parent pays a member's invoice, with a small overpayment (on account).
  { id: "B06", txnDate: "2026-06-13", valueDate: "2026-06-13", amount: 200000, direction: "credit",
    counterpartyHint: "UPL LIMITED", counterpartyAccount: "33445566778899",
    narration: "RTGS UPL LTD ON BEHALF UPL SPECIALITY", bankRef: "HDFCN26061306" },

  // 7. Galaxy — short pay by a small bank charge (auto-clears).
  { id: "B07", txnDate: "2026-06-11", valueDate: "2026-06-11", amount: 49650, direction: "credit",
    counterpartyHint: "GALAXY SURFACTANTS LTD", counterpartyAccount: "77001122334455",
    narration: "NEFT GALAXY SURF NET OF BANK CHGS", bankRef: "HDFCN26061107" },

  // 8. Vinati — account not in the master; identified by name only -> needs review,
  //    then a learned link.
  { id: "B08", txnDate: "2026-06-12", valueDate: "2026-06-12", amount: 95000, direction: "credit",
    counterpartyHint: "VINATI ORG LTD", counterpartyAccount: "99887766554433",
    narration: "NEFT VINATI ORG LTD INV PAYMENT", bankRef: "HDFCN26061208" },

  // 9. Tata — TDS short pay (auto-clears, books TDS receivable).
  { id: "B09", txnDate: "2026-06-10", valueDate: "2026-06-10", amount: 147000, direction: "credit",
    counterpartyHint: "TATA CHEMICALS LTD", counterpartyAccount: "60123456789012",
    narration: "RTGS TATA CHEM NET OF TDS 2 PCT", bankRef: "HDFCN26061009" },

  // 10. Tata — a small receipt with no matching invoice (unmatched receipt).
  { id: "B10", txnDate: "2026-06-14", valueDate: "2026-06-14", amount: 5000, direction: "credit",
    counterpartyHint: "TATA CHEMICALS LTD", counterpartyAccount: "60123456789012",
    narration: "NEFT TATA CHEM MISC", bankRef: "HDFCN26061410" },

  // 11. Deepak — two invoice numbers cited in the narration (reference-guided).
  { id: "B11", txnDate: "2026-06-11", valueDate: "2026-06-11", amount: 70000, direction: "credit",
    counterpartyHint: "DEEPAK NITRITE LTD", counterpartyAccount: "12398745600011",
    narration: "NEFT DEEPAK NITRITE BILL 2087 2088", bankRef: "HDFCN26061111" },

  // 12. Fine Organic — three invoices named in a PDF remittance advice.
  { id: "B12", txnDate: "2026-06-12", valueDate: "2026-06-12", amount: 100000, direction: "credit",
    counterpartyHint: "FINE ORGANIC IND", counterpartyAccount: "45600011122233",
    narration: "RTGS FINE ORGANIC SEE ADVICE", bankRef: "HDFCN26061212" },

  // 13. Unknown payer — no account, name, or remittance match (unidentified cash).
  { id: "B13", txnDate: "2026-06-13", valueDate: "2026-06-13", amount: 64000, direction: "credit",
    counterpartyHint: "XYZ TRADING CO", counterpartyAccount: "55667788990011",
    narration: "IMPS UPI COLLECTION REF 884412", bankRef: "HDFCN26061313" },

  // 14. Duplicate of line 1 — same payer, amount and date (netted, not new money).
  { id: "B14", txnDate: "2026-06-10", valueDate: "2026-06-10", amount: 118000, direction: "credit",
    counterpartyHint: "RELIANCE INDUSTRIES LTD", counterpartyAccount: "50100247700123",
    narration: "NEFT CR RELIANCE INDUSTRIES LTD PAYMENT", bankRef: "HDFCN26061014" },

  // 15. A credit from Mayur Exports that will bounce (its reversal is line 16). Both
  //     net out, so this money is not counted as a live receipt (PRD §10.7).
  { id: "B15", txnDate: "2026-06-12", valueDate: "2026-06-12", amount: 56000, direction: "credit",
    counterpartyHint: "MAYUR EXPORTS", counterpartyAccount: "22334455667788",
    narration: "NEFT MAYUR EXPORTS PAYMENT", bankRef: "HDFCN26061215" },

  // 16. Reversal — the Mayur Exports credit above bounced. The reversal and the
  //     original credit are both netted; the unidentified XYZ receipt stays live.
  { id: "B16", txnDate: "2026-06-14", valueDate: "2026-06-14", amount: 56000, direction: "debit",
    counterpartyHint: "MAYUR EXPORTS", counterpartyAccount: "22334455667788",
    narration: "NEFT RETURN CHEQUE BOUNCE REVERSAL", bankRef: "HDFCN26061416" },
];
