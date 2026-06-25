// String similarity for names and invoice numbers. Deterministic, no model.
// Jaro-Winkler for short strings, blended with token overlap so that
// "RELIANCE INDUSTRIES" and "RELIANCE INDS LTD" score high.

export function jaro(s1, s2) {
  if (s1 === s2) return 1;
  const len1 = s1.length, len2 = s2.length;
  if (len1 === 0 || len2 === 0) return 0;
  const matchDist = Math.max(0, Math.floor(Math.max(len1, len2) / 2) - 1);
  const s1m = new Array(len1).fill(false);
  const s2m = new Array(len2).fill(false);
  let matches = 0;
  for (let i = 0; i < len1; i++) {
    const start = Math.max(0, i - matchDist);
    const end = Math.min(i + matchDist + 1, len2);
    for (let j = start; j < end; j++) {
      if (s2m[j] || s1[i] !== s2[j]) continue;
      s1m[i] = true; s2m[j] = true; matches++; break;
    }
  }
  if (matches === 0) return 0;
  let t = 0, k = 0;
  for (let i = 0; i < len1; i++) {
    if (!s1m[i]) continue;
    while (!s2m[k]) k++;
    if (s1[i] !== s2[k]) t++;
    k++;
  }
  t /= 2;
  return (matches / len1 + matches / len2 + (matches - t) / matches) / 3;
}

export function jaroWinkler(s1, s2) {
  const j = jaro(s1, s2);
  let prefix = 0;
  for (let i = 0; i < Math.min(4, s1.length, s2.length); i++) {
    if (s1[i] === s2[i]) prefix++; else break;
  }
  return j + prefix * 0.1 * (1 - j);
}

// drop common company suffixes so they do not dominate the score
const STOP = new Set(["ltd", "limited", "pvt", "private", "llp", "inc", "co", "company", "corp", "the", "and", "industries", "inds", "enterprises", "ent"]);

function tokens(s) {
  return s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((t) => t && !STOP.has(t));
}

// token overlap (Jaccard-ish, order-free)
export function tokenOverlap(a, b) {
  const ta = new Set(tokens(a));
  const tb = new Set(tokens(b));
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  return inter / Math.max(ta.size, tb.size);
}

// blended similarity 0..1. Best of full-string Jaro-Winkler and token overlap.
export function similarity(a, b) {
  if (!a || !b) return 0;
  const na = a.toLowerCase().trim();
  const nb = b.toLowerCase().trim();
  if (na === nb) return 1;
  const jw = jaroWinkler(na, nb);
  const ov = tokenOverlap(a, b);
  return Math.max(jw * 0.85 + ov * 0.15, ov * 0.9 + jw * 0.1);
}
