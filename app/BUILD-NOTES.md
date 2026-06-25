# Cash Application Reconciliation — build notes

A working demo of the PRD. Front-end only (Vite + React + Tailwind, Aistra design
system). The reconciliation engine runs in the browser. The "model" tasks are
deterministic stand-ins so the run is reproducible, which is the PRD's whole point.

## Run it

```
cd app
npm install
npm run dev      # http://localhost:5182
npm run build    # production build, used to verify the whole bundle compiles
```

## The architecture (PRD §3): blocks first, language last

Natural language is how you author a rule, not how a rule runs. Plain instructions
compile once into a reviewed, versioned spec; a deterministic engine then runs that
spec the same way every time. The model is never in the match path.

Build order, reflected in `src/`:

1. `engine/` — the deterministic spine, pure JS, no React:
   - `operators.js` exact / numericTolerance / dateWindow / fuzzyText / lte / gte / range
   - `fuzzy.js` Jaro-Winkler + token overlap · `subsetSum.js` bounded many-to-one search
   - `normalize.js` pre-match transforms, dup/reversal flagging · `identify.js` payer resolution
   - `match.js` the five-layer pipeline · `score.js` confidence + bucketing
   - `shortpay.js` TDS / discount / bank charge / unexplained · `posting.js` the dummy payload
   - `spec.js` the rule spec + library + validation · `runner.js` orchestrates a batch
   - `compiler.js` the bounded NL compiler (refuses out-of-library asks) · `extract.js` model stand-ins
   - `learning.js` account links + narration rules
2. `data/` — demo sources built so every layer and bucket fires (see below)
3. `contexts/EngineContext.jsx` — active spec + history, learned rules, audit, batch state
4. `modules/run/` and `modules/setup/` — the nine screens

## What the demo proves

Running the seeded statement gives a ~54% straight-through rate across 13 receipts,
with every bucket populated and every match layer firing:

- Exact one-to-one, a part-open carry-forward invoice, remittance-guided (PDF),
  reference-guided (invoice numbers in narration), subset-sum many-to-one,
  fuzzy/name identification.
- Short pay by TDS (auto-clears, books TDS receivable), by early-payment discount
  (above the limit, so it needs approval), by bank charge (auto-clears), and an
  unexplained deduction (part-applied, raised in the deductions queue).
- Overpayment booked on account (group parent paying a member's invoice),
  unidentified cash parked and aged, a duplicate credit and a reversal netted out.

Confirm the Vinati account link in the break workspace, then re-run: the
straight-through rate climbs to ~62%. The Builder shows the compile -> review -> run
flow and refuses an out-of-library ask ("let the model decide the match") in plain
words.

## Design

All styling is the Aistra design system (`aistra-theme.css` v2.1), tokens only. No
hardcoded colours or arbitrary values anywhere in app code. Light + dark both hold;
layout collapses cleanly at 768px.
