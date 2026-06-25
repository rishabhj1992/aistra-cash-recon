# Cash Application Reconciliation Tool — Build Plan

A concrete plan to build the product in the PRD. It follows the PRD's core rule:
build the building blocks first, let plain instructions compile into a reviewed
spec, run that spec the same way every time, and put almost all the value into the
screen where a person works the breaks.

## 0. What we are building, in one line

A front-end demo app (Vite + React + Tailwind, Aistra design system) that takes a
bank statement and open invoices, runs a real deterministic match engine in the
browser, lets a person work the breaks, and shows a realistic posting preview, all
authored through a natural language layer that compiles to a reviewed spec.

## 1. Stack and reuse decision

Same stack and look as the morning product (Laxmi Sales Analytics):

- Vite 5 + React 18 + react-router-dom 6 + lucide-react.
- Tailwind 3 mapped onto Aistra tokens.
- Design system copied verbatim: `aistra-theme.css` (v2.1), `tailwind.config.js`,
  `postcss.config.js`, the `design-CLAUDE.md` and `COMPONENT-API.md` references.
- Brand: `data-brand="aistra"` (teal), light + dark both supported.
- Shared UI primitives (PageHeader, Section, Badge, KpiCard, ChartCard, EmptyState,
  Skeleton) reused and extended.

Nothing here invents a colour, font, radius, or component look. Every rule in
`design-CLAUDE.md` is binding.

Why front-end only: matches the PRD scope. Write back is a realistic dummy, not a
live post (PRD §4, §13). The "model" tasks (compile, remittance read, name resolve)
run as deterministic in-browser stand-ins so the demo is reproducible, which is
itself the PRD's whole point: compile once, run the same way every time.

## 2. The architecture, mapped to folders

The PRD's build order is the reverse of the fun order: blocks first, language last
(PRD §3.4). Folders follow that order.

```
app/src/
  engine/                  the deterministic spine (no React, pure JS, unit-shaped)
    normalize.js           pre-match transforms: names, numbers, dates, credit-only
    fuzzy.js               string similarity (Jaro-Winkler + token overlap)
    operators.js           exact, numericTolerance, dateWindow, fuzzyText, lte, gte, range
    subsetSum.js           bounded subset search for many-to-one (capped, oldest-first, ranked)
    spec.js                the rule spec object: shape, the cash-app default, validation
    identify.js            counterparty resolution (account -> narration -> remittance)
    match.js               the layered match pipeline (exact, remittance, reference, subset, fuzzy)
    score.js               confidence scoring + bucketing into the seven buckets
    shortpay.js            short-pay cause classifier (TDS, discount, bank charge, unexplained)
    posting.js             build the clearing entry / knock-offs / residuals payload
    runner.js              run(spec, sources, learned) -> full batch result
    compiler.js            the bounded NL compiler: five buckets -> draft spec, or refuse
    extract.js             model stand-ins: remittance read, name resolve, draft note
    learning.js            learned rules + account links: apply, record, list, edit
  data/                    the demo data (must make the demo land, PRD §19)
    customers.js           master: names + variants, GSTIN, bank accounts, terms, TDS, groups
    invoices.js            open + part-open invoices, wider than the statement window
    statement.js           bank lines: credits, a reversal, a duplicate, debits to drop
    remittances.js         two forms: narration text, and one PDF/email-like advice
    instructions.js        the five-bucket plain-language instructions for cash app
    store.js               fixed NOW, ids, helpers
  contexts/
    EngineContext.jsx      active spec + version history, run a batch, results, learned
                           rules, audit log, toasts; persists to localStorage
  components/
    ui.jsx                 shared primitives (extended with Confidence, Money, GapBar)
    layout/Shell.jsx       sidebar + topbar + theme/brand toggles, responsive
    layout/nav.js          nav model: Setup group, Run group
    charts/index.jsx       Sparkline + a small Donut/BarList for the summary
    SpecView.jsx           render a spec as readable lines (the review surface)
    SideBySide.jsx         receipt vs candidate invoices with the gap pre-worked
  lib/
    format.js              INR grouping, lakh/crore, dates, confidence label
  modules/
    setup/Builder.jsx      NL authoring: five buckets -> compiled spec -> approve
    setup/MasterData.jsx   customers, links, tolerances, TDS, auto-clear limit, learned rules
    run/Upload.jsx         drop statement, pick account + range, attach remittance, start
    run/Summary.jsx        counts + value by bucket, STP rate, the one next action
    run/Worklist.jsx       the core table: one row per receipt, filter/sort/bulk-approve
    run/Receipt.jsx        the break workspace: both sides, the gap, the rule checks, actions
    run/Deductions.jsx     short pays + disputes: reason code, owner, aging
    run/Unidentified.jsx   parked cash with aging and a research + apply flow
    run/Posting.jsx        realistic dummy write-back payload + confirm + audit log
  App.jsx, main.jsx, index.html
```

## 3. The rule spec (the spine, PRD §5)

A plain JS object, versioned, readable by both people and the runner:

```
{
  id, version, name, status: "draft" | "approved",
  sources: [{ key, label, fields:[{key,label,type}] }],
  mapping: { sourceKey: { standardField: sourceColumn } },
  transforms: [ {field, op} ... ],            // trim, normalize, creditOnly, fx
  matchKeys: [ {left, right, op, params} ],   // op from the operator library
  cardinality: { shape, groupBy, aggregate }, // oneToMany for cash app
  resolution: {
    autoClear: { enabled, valueLimit, minConfidence },
    shortPay:  { reasons:[...], tdsCheck, discountCheck },
    routing:   { bucket -> queue/owner },
    residual:  "leaveOpen" | "onAccount" | "writeOff"
  },
  output: { postingType, exportColumns },
  audit: { createdAt, createdBy, changeNote }
}
```

The five authoring buckets (PRD §6.1) map one-to-one onto this. The compiler targets
exactly these blocks and nothing else. If a bucket asks for an operator or action
not in the library, the compiler refuses in plain words and names the nearest thing
it can do (PRD §3.3, §6.3).

## 4. The match pipeline (PRD §8), deterministic

`runner.run(spec, sources, learned)`:

1. Extract + normalize. Read the statement, apply transforms, keep credits only,
   drop debits, net out reversals and duplicates.
2. Identify the payer per receipt: bank account -> master (incl. learned links);
   else narration name fuzzy match; else remittance payer; else unidentified.
3. Pull candidate invoices for that customer (and group members) in the wider window.
4. Match in layers, cheapest-and-surest first, stop on a confident hit:
   exact one-to-one -> remittance-guided -> reference-guided -> bounded subset sum
   -> fuzzy last resort.
5. Score each result (0..1) and bucket into the seven states: auto-matched,
   needs review, short payment, overpayment, unmatched bank, unmatched invoice,
   unidentified cash.

The model is never in the match path. The only model stand-ins run at read time:
remittance extraction, name resolution, and drafting break notes (PRD §15).

## 5. Short payment, handled properly (PRD §9)

A short pay is a match with a gap, not a fail. Classify the cause, then post by cause:

- TDS: gap ≈ expected TDS rate on the invoice -> knock off in full, book TDS
  receivable (very common in India).
- Early-payment discount per terms -> knock off in full, book the discount.
- Bank charge -> book the charge.
- Unexplained -> part-apply the cash, leave the invoice part open, raise a deduction
  item with a reason code and an owner.

## 6. Edge cases that must be in the demo data (PRD §10)

Many-to-one (subset sum), TDS short pay, discount short pay, bank charge, overpayment
/ advance, unidentified cash with aging, a date-boundary invoice, a partial
application carried across runs, a duplicate credit, a bounced reversal, a fuzzy name,
and a reference-guided narration. The data is built so each layer and each bucket
actually fires.

## 7. The learning loop (PRD §11)

Stored as visible, editable rules and links, never a black box:

- Confirm a new bank account -> customer link once; the next receipt from it is known.
- Tag a narration pattern as a bank charge once; the next identical one clears.

Learned items live in the master-data screen, listed, editable, removable. The
straight-through rate is shown rising as items are learned.

## 8. Screens (PRD §12), in build order

Run screens get the most care; the break workspace most of all (PRD §20).

1. Builder (setup): five buckets on the left, compiled spec in readable lines on the
   right, with approve / edit-and-recompile / reject, spec version + history, and the
   honest refusal when an ask is out of the library.
2. Master data (setup): customer master, account links, tolerances, TDS rates,
   discount terms, the auto-clear value limit, write-back settings, learned rules.
3. Upload + start (run): drop the statement, pick account + date range, confirm the
   ERP source, attach remittance, start the batch.
4. Batch summary (run): value-first counts by bucket, the STP rate, one clear next
   action.
5. Match worklist (run): one row per receipt; date, payer, amount, status, matched
   invoices, confidence, rule pass/fail; filter, group, sort by value and age; bulk
   approve the clean high-confidence rows.
6. Receipt detail + break workspace (run): the heart. Both sides together with the
   gap already worked out, each business rule shown passed or failed, the suspected
   cause, and the actions, including force match / split / residual.
7. Deductions + disputes queue (run): reason codes, owners, aging, track to closure.
8. Unidentified cash queue (run): parked, aged, with research + apply.
9. Posting preview + audit (run): the realistic dummy payload (clearing entry,
   invoices knocked off, residuals, resulting balances), a confirm step, and the
   audit log of every action with who/what/when/which spec version.

## 9. Controls and audit (PRD §14)

Auto-clear value limit set by the user; below it high-confidence clears with no
review, above it a person approves. Every action writes an audit record with the
spec version that ran. Learned rules are visible and editable.

## 10. Build phases (PRD §17), as the actual work order

1. Scaffold + design system copy + shell + routing + contexts.
2. Engine blocks + spec + runner (cash-app logic only), unit-shaped.
3. Demo data covering every edge case; wire the runner to it.
4. Run screens: upload, summary, worklist, receipt/break workspace, queues.
5. Short-pay reasons, edge cases, the learning loop.
6. The NL authoring layer + reviewed spec (Builder).
7. The realistic dummy write-back + audit + controls (Posting).
8. Polish, demo defaults, a full end-to-end run, dark-mode + 768px pass.

## 11. Success criteria for the demo

- A clean end-to-end run on the sample data with a believable STP rate.
- Every bucket has at least one real receipt in it.
- The subset-sum many-to-one case resolves and is explainable.
- The TDS short pay is detected from the rate and posts correctly.
- The compile -> review -> run flow works and the compiler refuses one out-of-library
  ask honestly.
- Learning a link visibly raises the STP rate on a re-run.
- The posting preview shows a realistic payload and the audit log fills in.
- Passes the design bar: tokens only, dark mode holds, nothing clips at 768px.
