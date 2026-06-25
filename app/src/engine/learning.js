// The learning loop (PRD §11). Stored as visible, editable rules and links, not a
// black box. Two kinds for v1:
//  - accountLinks: a bank account tail -> customer id, confirmed by a person once.
//  - narrationRules: a narration pattern -> a fixed resolution (e.g. bank charge).
// The runner reads these; the master-data screen lists and edits them.

import { accountTail } from "./normalize.js";

export const emptyLearned = () => ({ accountLinks: {}, narrationRules: [] });

// confirm a new account -> customer link (used from the receipt workspace)
export function learnAccountLink(learned, account, customerId, customerName) {
  const tail = accountTail(account);
  if (!tail) return learned;
  return {
    ...learned,
    accountLinks: { ...learned.accountLinks, [tail]: customerId },
    _last: { kind: "accountLink", tail, customerId, customerName, at: new Date().toISOString() },
  };
}

// tag a narration pattern as a known resolution (e.g. always a bank charge)
export function learnNarrationRule(learned, pattern, resolution, label) {
  const rule = { id: `nr_${learned.narrationRules.length + 1}`, pattern, resolution, label };
  return { ...learned, narrationRules: [...learned.narrationRules, rule], _last: { kind: "narrationRule", ...rule } };
}

export function removeNarrationRule(learned, id) {
  return { ...learned, narrationRules: learned.narrationRules.filter((r) => r.id !== id) };
}
export function removeAccountLink(learned, tail) {
  const links = { ...learned.accountLinks };
  delete links[tail];
  return { ...learned, accountLinks: links };
}

// does a narration match a learned rule?
export function matchNarrationRule(learned, narration) {
  if (!narration) return null;
  return learned.narrationRules.find((r) => narration.toLowerCase().includes(r.pattern.toLowerCase())) || null;
}
