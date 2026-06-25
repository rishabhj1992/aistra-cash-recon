// Open invoices pulled from the ERP (PRD §7.2). The pull window reaches wider than
// the statement (June 2026) so a receipt can match an invoice raised just outside
// it. Some invoices are part-open, carried across periods (PRD §10.6).
// Amounts in INR. openAmount is what remains; grossAmount is the full invoice.

export const INVOICES = [
  // Reliance: an exact one-to-one, a part-open older invoice (date boundary + carry
  // forward), and one that will be short-paid for an unexplained reason.
  { id: "I01", customerId: "C1", invoiceNumber: "INV-2001", invoiceDate: "2026-05-10", dueDate: "2026-06-24", grossAmount: 118000, openAmount: 118000, currency: "INR", tdsRate: 2 },
  { id: "I02", customerId: "C1", invoiceNumber: "INV-1990", invoiceDate: "2026-04-05", dueDate: "2026-05-20", grossAmount: 200000, openAmount: 80000, currency: "INR", tdsRate: 2 }, // part-open from last period
  { id: "I03", customerId: "C1", invoiceNumber: "INV-2002", invoiceDate: "2026-05-15", dueDate: "2026-06-29", grossAmount: 120000, openAmount: 120000, currency: "INR", tdsRate: 2 },

  // Aarti: three invoices that sum to a single receipt (subset sum, many-to-one).
  { id: "I04", customerId: "C2", invoiceNumber: "INV-2010", invoiceDate: "2026-05-02", dueDate: "2026-07-01", grossAmount: 80000, openAmount: 80000, currency: "INR", tdsRate: 2 },
  { id: "I05", customerId: "C2", invoiceNumber: "INV-2011", invoiceDate: "2026-05-08", dueDate: "2026-07-07", grossAmount: 60000, openAmount: 60000, currency: "INR", tdsRate: 2 },
  { id: "I06", customerId: "C2", invoiceNumber: "INV-2012", invoiceDate: "2026-05-20", dueDate: "2026-07-19", grossAmount: 35000, openAmount: 35000, currency: "INR", tdsRate: 2 },

  // Pidilite: one large invoice short-paid by an early-payment discount (above the
  // auto-clear limit, so it needs an approval), and one left open for context.
  { id: "I07", customerId: "C3", invoiceNumber: "INV-2020", invoiceDate: "2026-06-05", dueDate: "2026-07-05", grossAmount: 250000, openAmount: 250000, currency: "INR", tdsRate: 0 },
  { id: "I08", customerId: "C3", invoiceNumber: "INV-2021", invoiceDate: "2026-06-08", dueDate: "2026-07-08", grossAmount: 75000, openAmount: 75000, currency: "INR", tdsRate: 0 },

  // UPL group: a member's invoice paid by the parent, with a small overpayment
  // booked on account.
  { id: "I09", customerId: "C9", invoiceNumber: "INV-2030", invoiceDate: "2026-05-12", dueDate: "2026-06-26", grossAmount: 185000, openAmount: 185000, currency: "INR", tdsRate: 0 },

  // Galaxy: one short-paid by a small bank charge (auto-clears), one left open.
  { id: "I10", customerId: "C5", invoiceNumber: "INV-2040", invoiceDate: "2026-06-01", dueDate: "2026-07-01", grossAmount: 50000, openAmount: 50000, currency: "INR", tdsRate: 2 },
  { id: "I11", customerId: "C5", invoiceNumber: "INV-2041", invoiceDate: "2026-06-09", dueDate: "2026-07-09", grossAmount: 40000, openAmount: 40000, currency: "INR", tdsRate: 2 },

  // Vinati: an exact match, but the payer is identified only by name (no account in
  // master) so it needs review, then becomes a learned link.
  { id: "I12", customerId: "C6", invoiceNumber: "INV-2050", invoiceDate: "2026-06-02", dueDate: "2026-07-02", grossAmount: 95000, openAmount: 95000, currency: "INR", tdsRate: 2 },

  // Tata: one short-paid by TDS (auto-clears with a TDS receivable booking).
  { id: "I13", customerId: "C7", invoiceNumber: "INV-2060", invoiceDate: "2026-05-22", dueDate: "2026-07-06", grossAmount: 150000, openAmount: 150000, currency: "INR", tdsRate: 2 },

  // Deepak: two invoices cited by number in the narration (reference-guided).
  { id: "I14", customerId: "C8", invoiceNumber: "INV-2087", invoiceDate: "2026-05-28", dueDate: "2026-06-27", grossAmount: 42000, openAmount: 42000, currency: "INR", tdsRate: 0 },
  { id: "I15", customerId: "C8", invoiceNumber: "INV-2088", invoiceDate: "2026-06-03", dueDate: "2026-07-03", grossAmount: 28000, openAmount: 28000, currency: "INR", tdsRate: 0 },

  // Fine Organic: three invoices named in a PDF remittance advice (remittance-guided).
  { id: "I16", customerId: "C10", invoiceNumber: "INV-2100", invoiceDate: "2026-05-30", dueDate: "2026-06-29", grossAmount: 33000, openAmount: 33000, currency: "INR", tdsRate: 0 },
  { id: "I17", customerId: "C10", invoiceNumber: "INV-2101", invoiceDate: "2026-06-04", dueDate: "2026-07-04", grossAmount: 27000, openAmount: 27000, currency: "INR", tdsRate: 0 },
  { id: "I18", customerId: "C10", invoiceNumber: "INV-2102", invoiceDate: "2026-06-06", dueDate: "2026-07-06", grossAmount: 40000, openAmount: 40000, currency: "INR", tdsRate: 0 },
];
