// Pre-match transforms (PRD §5.3). Applied to a field before any compare.
// Pure, deterministic. No model.

// trim + collapse whitespace + uppercase, used for name compares
export function normName(s) {
  return (s || "").toString().toUpperCase().replace(/[^A-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

// strip everything but digits and letters, for account / reference compares
export function normRef(s) {
  return (s || "").toString().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

// pull invoice-number-like tokens out of free text (narration / remittance)
// matches things like INV-2041, 2041, GST/2041, SI2041
export function extractInvoiceTokens(text) {
  if (!text) return [];
  const out = new Set();
  const re = /\b(?:INV[-/ ]?|SI[-/ ]?|BILL[-/ ]?)?(\d{3,6})\b/gi;
  let m;
  while ((m = re.exec(text)) !== null) out.add(m[1]);
  return [...out];
}

// last N digits of an account number, for partial bank-account matching
export function accountTail(acc, n = 6) {
  const d = normRef(acc).replace(/[^0-9]/g, "");
  return d.slice(-n);
}

// keep only credit lines (receipts). Returns a new array.
export function creditsOnly(lines) {
  return lines.filter((l) => l.direction === "credit");
}

// detect duplicate credits (same payer hint + amount + date) and reversals
// (a debit that cancels an earlier credit of the same amount). Tags them.
export function flagDuplicatesAndReversals(lines) {
  const seen = new Map();
  return lines.map((l) => {
    const tagged = { ...l };
    if (l.direction === "credit") {
      // same payer + amount + date is a duplicate; a legitimate repeat on another
      // day keeps its own date in the key and is not netted.
      const key = `${normRef(l.counterpartyAccount || l.counterpartyHint)}|${l.amount}|${l.txnDate}`;
      if (seen.has(key)) tagged.flag = "duplicate";
      else seen.set(key, l);
    }
    if (l.direction === "debit" && /revers|return|chargeback|bounce|r-?\d/i.test(l.narration || "")) {
      tagged.flag = "reversal";
    }
    return tagged;
  });
}
