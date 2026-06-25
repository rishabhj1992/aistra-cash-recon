// Remittance advice (PRD §7.4), keyed by the bank reference of the receipt it
// explains. Two supported forms in v1: text inside the narration (handled by the
// reference-guided layer, no object needed), and one rich form, a PDF/email here
// shown as a structured object the model would extract.

export const REMITTANCES = {
  // Fine Organic sent a PDF advice listing the invoices the payment covers.
  HDFCN26061212: {
    kind: "pdf",
    fileName: "FineOrganic_RemittanceAdvice_Jun2026.pdf",
    payer: "Fine Organic Industries Ltd",
    date: "2026-06-12",
    total: 100000,
    invoices: ["INV-2100", "INV-2101", "INV-2102"],
    raw: "Payment advice from Fine Organic Industries Ltd. We have remitted INR 1,00,000 against invoices INV-2100 (33,000), INV-2101 (27,000) and INV-2102 (40,000). UTR HDFCN26061212.",
  },
};
