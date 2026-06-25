// The five plain-language buckets a user writes (PRD §6.1). These compile into the
// cash-application spec. They map one-to-one onto the spec parts in §5. This is the
// demo's authored rule; the Builder screen lets a person edit and recompile them.

export const DEFAULT_INSTRUCTIONS = {
  documents: `We have three documents. A bank statement from HDFC with the day's receipts. The open invoices from our ERP. The customer master with names, bank accounts, TDS rates and payment terms. Some receipts also come with a remittance advice, in the narration or as a PDF.`,

  fields: `On the bank statement the columns are transaction date, amount, debit or credit, the remitter name, the remitter account and the narration, plus a UTR reference. On invoices we have the customer, the invoice number, the invoice date, the due date, the gross amount, the open amount and the TDS rate.`,

  rules: `Keep only the credit lines. Match a receipt to an invoice when the amounts are equal within ₹1 and the dates are within 75 days. Identify the customer first by the remitter bank account, then by the remitter name at 82% name similarity, then by the remittance advice. For one receipt that pays many invoices, find the set of the customer's open invoices whose total equals the receipt within ₹1, oldest first.`,

  cases: `Handle short payments by cause. If the gap equals the TDS on the invoice, knock the invoice off in full and book a TDS receivable. If it is the early-payment discount and the customer paid before the due date, book the discount. A small gap is a bank charge. Anything else is an unexplained deduction: part-apply the cash and raise a deduction with an owner. Handle overpayment by applying what is invoiced and parking the rest on account. Send unidentified cash to its own queue.`,

  output: `Auto-clear clean, high-confidence matches up to ₹2,00,000; above that a person approves. Produce the clearing entry, the invoices knocked off and any residual, and an export. The post to the ERP is a realistic preview, not a live write back.`,
};

// a deliberately out-of-library ask, to show the compiler refusing honestly. Wired
// into the Builder as a one-click "try an unsupported rule" example.
export const UNSUPPORTED_EXAMPLE = `Let the AI model read each receipt and decide the best invoice match on its own, learning the pattern automatically over time.`;
