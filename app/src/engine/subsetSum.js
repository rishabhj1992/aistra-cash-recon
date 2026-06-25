// Bounded subset search (PRD §5.4, §8.4 step 4). Find the group of open invoices
// whose total equals a receipt within tolerance. Constrained hard for safety and
// speed: cap the group size, prefer oldest-first, short-circuit early, and rank
// candidate groups by how close the total is and how well the dates line up.

// invoices: [{id, openAmount, invoiceDate, ...}], already filtered to one customer
// target: receipt amount
// returns ranked candidate groups: [{ invoices, total, diff, score }]
export function subsetSum(invoices, target, opts = {}) {
  const tolAbs = opts.tolAbs ?? 1;
  const tolPct = opts.tolPct ?? 0;
  const maxGroup = opts.maxGroup ?? 4;
  const maxCandidates = opts.maxCandidates ?? 5;
  const tol = Math.max(tolAbs, (tolPct / 100) * target);

  // oldest first; this both matches finance convention and prunes well
  const sorted = [...invoices].sort((a, b) => new Date(a.invoiceDate) - new Date(b.invoiceDate));
  const n = sorted.length;
  const results = [];
  let explored = 0;
  const EXPLORE_CAP = 20000; // backstop so a pathological set cannot hang the UI

  // depth-first over combinations up to maxGroup, with pruning
  function dfs(startIdx, chosen, sum) {
    if (explored++ > EXPLORE_CAP) return;
    if (chosen.length > 0) {
      const diff = Math.abs(sum - target);
      if (diff <= tol) {
        results.push({ invoices: [...chosen], total: sum, diff });
      }
    }
    if (chosen.length >= maxGroup) return;
    if (sum - tol > target) return; // overshot, no point adding more (amounts positive)
    for (let i = startIdx; i < n; i++) {
      const inv = sorted[i];
      if (inv.openAmount <= 0) continue;
      chosen.push(inv);
      dfs(i + 1, chosen, sum + inv.openAmount);
      chosen.pop();
    }
  }
  dfs(0, [], 0);

  // rank: closeness first, then fewer invoices, then tighter date spread
  results.sort((a, b) => {
    if (Math.abs(a.diff - b.diff) > 0.01) return a.diff - b.diff;
    if (a.invoices.length !== b.invoices.length) return a.invoices.length - b.invoices.length;
    return dateSpread(a.invoices) - dateSpread(b.invoices);
  });

  // de-dup identical id sets, keep the best N
  const seen = new Set();
  const out = [];
  for (const r of results) {
    const key = r.invoices.map((i) => i.id).sort().join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...r, score: scoreGroup(r, target) });
    if (out.length >= maxCandidates) break;
  }
  return out;
}

function dateSpread(invs) {
  const ds = invs.map((i) => new Date(i.invoiceDate).getTime());
  return (Math.max(...ds) - Math.min(...ds)) / 86400000;
}

// confidence for a subset group: exact total + few invoices + tight dates = high
function scoreGroup(r, target) {
  const closeness = 1 - Math.min(1, r.diff / (target || 1));
  const sizePenalty = (r.invoices.length - 1) * 0.04;
  const spreadPenalty = Math.min(0.1, dateSpread(r.invoices) / 1200);
  return Math.max(0.6, Math.min(0.97, closeness - sizePenalty - spreadPenalty));
}
