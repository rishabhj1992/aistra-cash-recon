// The rule spec (PRD §5): the structured, versioned object the natural language
// compiles into, the user approves, and the runner executes. It is the most
// reusable asset. Every reconciliation is this same object with different settings.

import { OPERATORS } from "./operators.js";

// the building blocks the compiler is allowed to target. Anything outside this
// list is refused in plain words (PRD §3.3).
export const LIBRARY = {
  operators: Object.keys(OPERATORS),
  transforms: ["trimName", "normalizeNumber", "normalizeDate", "creditOnly", "fxConvert"],
  resolutionActions: ["autoClear", "shortPayTDS", "shortPayDiscount", "shortPayBankCharge", "shortPayUnexplained", "overpayOnAccount", "routeQueue", "residualLeaveOpen"],
  cardinalities: ["oneToOne", "oneToMany", "manyToMany"],
};

// The default, approved cash-application spec. This is what the demo's natural
// language instructions compile into. It is realistic and India-aware.
export function cashApplicationSpec() {
  return {
    id: "spec_cash_app",
    version: 3,
    name: "Bank cash application",
    type: "bankCashApplication",
    status: "approved",
    createdAt: "2026-06-20T09:00:00",
    createdBy: "Rishabh Jhunjhunwala",
    changeNote: "Raised auto-clear limit to ₹2,00,000 after a clean month.",

    sources: [
      { key: "bank", label: "Bank statement", role: "left",
        fields: [
          { key: "txnDate", label: "Transaction date", type: "date" },
          { key: "valueDate", label: "Value date", type: "date" },
          { key: "amount", label: "Amount", type: "money" },
          { key: "direction", label: "Direction", type: "enum" },
          { key: "counterpartyHint", label: "Counterparty name hint", type: "text" },
          { key: "counterpartyAccount", label: "Counterparty account", type: "text" },
          { key: "narration", label: "Narration", type: "text" },
          { key: "bankRef", label: "Bank reference", type: "text" },
        ] },
      { key: "invoices", label: "Open invoices", role: "right",
        fields: [
          { key: "customer", label: "Customer", type: "text" },
          { key: "invoiceNumber", label: "Invoice number", type: "text" },
          { key: "invoiceDate", label: "Invoice date", type: "date" },
          { key: "dueDate", label: "Due date", type: "date" },
          { key: "grossAmount", label: "Gross amount", type: "money" },
          { key: "openAmount", label: "Open amount", type: "money" },
          { key: "currency", label: "Currency", type: "enum" },
          { key: "tdsRate", label: "TDS rate", type: "pct" },
        ] },
      { key: "customers", label: "Customer master", role: "reference" },
      { key: "remittance", label: "Remittance advice", role: "optional" },
    ],

    mapping: {
      bank: { txnDate: "Txn Date", amount: "Amount (INR)", direction: "Dr/Cr", counterpartyHint: "Remitter", counterpartyAccount: "Remitter A/c", narration: "Narration", bankRef: "UTR" },
      invoices: { customer: "Customer", invoiceNumber: "Invoice", grossAmount: "Gross", openAmount: "Open" },
    },

    transforms: [
      { field: "bank.counterpartyHint", op: "trimName" },
      { field: "bank.amount", op: "normalizeNumber" },
      { field: "bank.txnDate", op: "normalizeDate" },
      { field: "bank", op: "creditOnly" },
    ],

    matchKeys: [
      { left: "bank.amount", right: "invoices.openAmount", op: "numericTolerance", params: { abs: 1, pct: 0 } },
      { left: "bank.txnDate", right: "invoices.invoiceDate", op: "dateWindow", params: { days: 75 } },
      { left: "bank.counterpartyHint", right: "invoices.customer", op: "fuzzyText", params: { min: 0.82 } },
    ],

    cardinality: { shape: "oneToMany", groupBy: "invoices.customer", aggregate: "sum(openAmount)" },

    resolution: {
      autoClear: { enabled: true, valueLimit: 200000, minConfidence: 0.85 },
      shortPay: {
        reasons: ["TDS", "Discount", "BankCharge", "Unexplained"],
        tdsCheck: true,           // compare the gap to the invoice TDS rate
        tdsTolerancePct: 0.4,     // gap within 0.4% of expected TDS still counts
        discountCheck: true,      // gap within terms early-payment discount
        bankChargeMax: 600,       // a small unexplained gap is treated as a bank charge
        bankChargePctMax: 1,      // ...but only if it is also under 1% of the receipt
      },
      overpay: { action: "overpayOnAccount" },
      routing: {
        needsReview: { queue: "Review", owner: "Cash team" },
        shortPay: { queue: "Deductions", owner: "Deductions desk" },
        overpay: { queue: "Review", owner: "Cash team" },
        unidentified: { queue: "Unidentified cash", owner: "Cash team" },
      },
      residual: "residualLeaveOpen",
    },

    output: { postingType: "incomingPaymentClearing", exportColumns: ["UTR", "Customer", "Invoices", "Applied", "Residual", "Reason"] },

    audit: { versioned: true },
  };
}

// validate that a spec only uses blocks in the library. Returns { ok, errors[] }.
export function validateSpec(spec) {
  const errors = [];
  for (const k of spec.matchKeys || []) {
    if (!LIBRARY.operators.includes(k.op)) errors.push(`Operator "${k.op}" is not in the block library.`);
  }
  for (const t of spec.transforms || []) {
    if (!LIBRARY.transforms.includes(t.op)) errors.push(`Transform "${t.op}" is not in the block library.`);
  }
  if (spec.cardinality && !LIBRARY.cardinalities.includes(spec.cardinality.shape)) {
    errors.push(`Cardinality "${spec.cardinality.shape}" is not supported.`);
  }
  return { ok: errors.length === 0, errors };
}

// human-readable lines for the spec review surface (PRD §6.2 step 3)
export function specToLines(spec) {
  const lines = [];
  lines.push({ group: "Documents", text: `Expect ${spec.sources.length} sources: ${spec.sources.map((s) => s.label).join(", ")}.` });
  for (const k of spec.matchKeys) {
    const op = OPERATORS[k.op];
    const p = k.params || {};
    let how = op ? op.label.toLowerCase() : k.op;
    if (k.op === "numericTolerance") how = p.abs ? `within ₹${p.abs}` : `within ${p.pct}%`;
    if (k.op === "dateWindow") how = `within ${p.days} days`;
    if (k.op === "fuzzyText") how = `at least ${Math.round((p.min || 0.8) * 100)}% name similarity`;
    lines.push({ group: "Match rules", text: `Match ${pretty(k.left)} to ${pretty(k.right)} ${how}.` });
  }
  lines.push({ group: "Match rules", text: "For one receipt against many invoices, find the set of the customer's open invoices whose total equals the receipt within ₹1, oldest first, group of at most 4." });
  const ac = spec.resolution.autoClear;
  lines.push({ group: "Resolution", text: ac.enabled ? `Auto-clear matches at or above ${Math.round(ac.minConfidence * 100)}% confidence, up to ₹${ac.valueLimit.toLocaleString("en-IN")}. Above that a person approves.` : "No auto-clear; every match is reviewed." });
  lines.push({ group: "Resolution", text: "Short pay: if the gap matches the invoice TDS rate, knock off in full and book TDS receivable. If within early-payment discount terms, book the discount. A small gap is treated as a bank charge. Otherwise part-apply and raise a deduction with an owner." });
  lines.push({ group: "Resolution", text: "Overpayment: apply what is invoiced, post the rest as an on-account advance." });
  lines.push({ group: "Output", text: "Produce a clearing entry, the invoices knocked off, residuals, and an export. Post is a realistic preview, not a live write back." });
  return lines;
}

function pretty(ref) {
  const map = {
    "bank.amount": "the receipt amount", "invoices.openAmount": "the invoice open amount",
    "bank.txnDate": "the receipt date", "invoices.invoiceDate": "the invoice date",
    "bank.counterpartyHint": "the payer name", "invoices.customer": "the customer",
  };
  return map[ref] || ref;
}
