// Customer master (PRD §7.3): names + known variants, GSTIN, bank accounts,
// terms, default TDS rate, group links. The account -> customer map grows as a
// person confirms new links (the learning loop).

export const CUSTOMERS = [
  { id: "C1", name: "Reliance Industries Ltd", nameVariants: ["RELIANCE INDS LTD", "RIL"], gstin: "27AAACR5055K1Z7",
    bankAccounts: ["50100247700123"], terms: "Net 45", tdsRate: 2, discountPct: 0 },
  { id: "C2", name: "Aarti Industries Ltd", nameVariants: ["AARTI INDS", "AARTI IND LTD"], gstin: "24AABCA1234M1Z5",
    bankAccounts: ["91200056788011"], terms: "Net 60", tdsRate: 2, discountPct: 0 },
  { id: "C3", name: "Pidilite Industries Ltd", nameVariants: ["PIDILITE INDS"], gstin: "27AAACP1234Q1Z3",
    bankAccounts: ["00112233445566"], terms: "Net 30", tdsRate: 0, discountPct: 2, discountDays: 15 },
  { id: "C4", name: "UPL Limited", nameVariants: ["UPL LTD", "UNITED PHOSPHORUS"], gstin: "24AAACU0982R1ZK",
    bankAccounts: ["33445566778899"], terms: "Net 45", tdsRate: 0, discountPct: 0, groupMembers: ["C9"] },
  { id: "C5", name: "Galaxy Surfactants Ltd", nameVariants: ["GALAXY SURF"], gstin: "27AAACG7654L1Z1",
    bankAccounts: ["77001122334455"], terms: "Net 30", tdsRate: 2, discountPct: 0 },
  { id: "C6", name: "Vinati Organics Ltd", nameVariants: ["VINATI ORGANICS"], gstin: "27AAACV3456N1Z9",
    bankAccounts: [], terms: "Net 30", tdsRate: 2, discountPct: 0 }, // no account in master yet -> name match + learning
  { id: "C7", name: "Tata Chemicals Ltd", nameVariants: ["TATA CHEM"], gstin: "24AAACT2727Q1ZW",
    bankAccounts: ["60123456789012"], terms: "Net 45", tdsRate: 2, discountPct: 0 },
  { id: "C8", name: "Deepak Nitrite Ltd", nameVariants: ["DEEPAK NITRITE"], gstin: "24AAACD1234P1Z2",
    bankAccounts: ["12398745600011"], terms: "Net 30", tdsRate: 0, discountPct: 0 },
  { id: "C9", name: "UPL Speciality Chemicals", nameVariants: ["UPL SPECIALITY"], gstin: "24AAACU0982R2ZJ",
    bankAccounts: [], terms: "Net 45", tdsRate: 0, discountPct: 0, parent: "C4" },
  { id: "C10", name: "Fine Organic Industries Ltd", nameVariants: ["FINE ORGANICS", "FINE ORG"], gstin: "27AABCF6789M1Z4",
    bankAccounts: ["45600011122233"], terms: "Net 30", tdsRate: 0, discountPct: 0 },
];

export const customerById = (id) => CUSTOMERS.find((c) => c.id === id);
export const customerName = (id) => customerById(id)?.name || id;
