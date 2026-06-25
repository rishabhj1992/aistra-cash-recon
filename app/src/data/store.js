// Fixed "today" for relative-time math, and re-exports so screens import from one
// place. NOW is frozen so the demo is reproducible (the whole point of the runner).

export const NOW = new Date("2026-06-25T10:00:00");

export { CUSTOMERS, customerById, customerName } from "./customers.js";
export { INVOICES } from "./invoices.js";
export { STATEMENT, BANK_ACCOUNT } from "./statement.js";
export { REMITTANCES } from "./remittances.js";
export { DEFAULT_INSTRUCTIONS, UNSUPPORTED_EXAMPLE } from "./instructions.js";

// the sources object the runner consumes
import { CUSTOMERS } from "./customers.js";
import { INVOICES } from "./invoices.js";
import { STATEMENT } from "./statement.js";
import { REMITTANCES } from "./remittances.js";

export function buildSources() {
  return {
    statement: STATEMENT,
    invoices: INVOICES,
    customers: CUSTOMERS,
    remittances: REMITTANCES,
  };
}
