# Cash Application Reconciliation Tool

## Product Requirements Document, Version 1.0

Owner: Rishabh Jhunjhunwala, VP Product and Solutions, Aistra
Status: For build
Scope: Version 1, bank cash application, built on a general reconciliation spine

---

## 1. What this is, in one paragraph

A company receives money into its bank accounts every day from customers. Each
receipt has to be applied against the right open invoice or invoices in the ERP,
so the invoice is marked paid and the receivables ledger stays clean. Today a
person does this by hand. They read the bank statement, work out who paid, find
which invoices the payment covers, deal with the cases where the amount does not
line up, and post the result into SAP or Oracle. It is slow, it piles up at
period end, and the hard cases eat most of the time. This tool takes in the bank
statement and the open invoices, matches receipts to invoices on its own where it
can, scores each match, and gives a person a clean place to finish the rest. It
then writes the result back to the ERP, with a full record of every action.

---

## 2. Why we are building it this way

This tool is the first real build on top of a general reconciliation engine. So
two goals run side by side.

1. Ship one strong vertical: bank cash application that works end to end and demos
   well.
2. Prove the general spine underneath it, so the same engine extends to three way
   match, GST input credit, and other cases later by changing instructions, not
   code.

Everything in this PRD is designed to serve both goals at once. The cash
application logic is concrete. The layer it sits on is general.

---

## 3. The core architecture decision

This is the most important section. Read it before anything else.

### 3.1 Natural language is how you author a rule, not how a rule runs

We are building a natural language rule engine. A user writes plain instructions
in a few clear buckets, and the system turns them into a working reconciliation.
There are two ways to do this, and only one is safe for a finance tool.

The unsafe way: the model reads the instructions and decides each match live, at
run time. The logic is then whatever the model interpreted that day. It is not
repeatable and not easy to audit. The same instruction can behave differently
across runs or model versions. When an auditor asks which rule cleared a receipt,
"the model read a paragraph" does not pass review.

The way we will build it: natural language is the authoring layer, not the runtime.
The user writes instructions. The model compiles them once into a structured,
human readable, versioned rule spec. The user reviews and approves that spec. From
then on, a plain deterministic engine runs the spec on every batch. The model is
out of the matching path. Same input, same rule, same result, every time, with a
spec you can show an auditor.

In short: compile once, review, then run deterministically. Do not interpret every
row live.

### 3.2 The model still does what only it can do

Keeping the model out of the match decision does not mean keeping it out of the
tool. At run time the model still does the work it is uniquely good at, all of
which is reading messy text, not deciding matches:

- Pull invoice numbers and amounts out of a remittance email or PDF.
- Resolve a payer name to a customer when the bank account is not in the master.
- Draft the short note that explains a break, or the query to send a customer.

These tasks are fuzzy by nature, so the model fits. Match decisions are not fuzzy,
so they stay deterministic.

### 3.3 The bounded compiler

The engine can only do what its set of building blocks supports. Natural language
does not give endless power. It gives a friendly way to assemble blocks that
already exist. So the compiler is bounded. It compiles to a known set of building
blocks. If an instruction asks for something the library cannot do, the compiler
says so in plain words. It does not improvise something that looks right and is
wrong. A compiler that refuses an unknown ask is far safer than one that guesses.

### 3.4 The build order this forces

Because the compiler can only target blocks that exist, you cannot build the
natural language layer first. The order is the reverse of how it is fun to think
about it.

1. Build the building block library: the match operators, the subset search, fuzzy
   match, tolerance, the resolution actions, and the write back.
2. Define the spec format, which is the structured object those blocks assemble
   into.
3. Build the deterministic runner that executes a spec.
4. Then build the natural language compiler on top. Plain text in, reviewed spec
   out.

For the demo we do not build the fully general engine. We build bank cash
application as one concrete vertical, on this spine, and we author its spec through
the natural language layer. That proves the whole idea end to end on a real case
without overbuilding.

---

## 4. Scope for version 1

### In scope

- One reconciliation type: bank cash application, incoming receipts matched to open
  customer invoices.
- Inputs: bank statement upload, open invoices from the ERP, customer master, and
  remittance advice.
- Remittance in two forms: text inside the bank narration, and one rich form, a PDF
  or email. Not all four forms.
- The match pipeline with layered matching and confidence scoring.
- Short payment handling with a reason taxonomy.
- The full set of break buckets and the resolution workspace.
- A learning loop that remembers how a person cleared a break.
- The natural language authoring layer and the reviewed spec.
- Write back to the ERP shown as a realistic dummy preview, not a live connection.

### Out of scope for version 1

- Live write back to SAP or Oracle. We show the exact payload and a confirmation
  screen, but do not post.
- Other reconciliation types. The spine supports them, but we do not build them yet.
- More than one bank format at launch, unless time allows. Design for many, support
  one well first.
- Remittance by structured file feed and by direct email inbox polling. Upload is
  enough for v1.

---

## 5. The rule spec, the spine of everything

Every reconciliation, including this one, is the same object with different
settings. The spec is what the natural language compiles into, what the user
approves, and what the runner executes. This is the most reusable asset we build.

A spec has these parts.

### 5.1 Sources

A list of the documents involved, 2 or more. For cash application:

- Bank statement: the receipts.
- Open invoices: from the ERP.
- Customer master: names, bank accounts, terms, TDS rates.
- Remittance advice: optional per receipt.

Each source declares its fields and their types.

### 5.2 Field model and mapping

For each source, the standard fields we care about, and a mapping from the source
column to the standard field. The mapping is saved per source, so it is set once,
not every run. Standard fields for the bank statement: transaction date, value
date, amount, direction (credit or debit), counterparty name hint, counterparty
account, narration, bank reference. For invoices: customer, invoice number, invoice
date, due date, gross amount, open amount, currency, tax and TDS details.

### 5.3 Pre match transforms

Changes applied to a field before any compare. For cash application: trim and
normalize names, normalize date and number formats, keep only credit lines from
the bank, and convert currency if a receipt and invoice differ in currency.

### 5.4 Match keys and operators

The heart of the rule. For each key, the field on each side and an operator. The
operator library:

- Exact: values must be equal after normalizing.
- Numeric tolerance: equal within an absolute amount or a percent.
- Date window: within a set number of days.
- Fuzzy text: similar above a set score, for names and invoice numbers.
- Less than or equal, greater than or equal: for one sided limits.
- Range: between two bounds.
- Subset sum: a group of records on one side whose total equals the value on the
  other side, within tolerance. This is the building block for the many to one case.

### 5.5 Cardinality

How records relate. One to one, one to many, or many to many. For cash application
the common shape is one receipt to many invoices. When grouped, the spec states the
group by field, here the customer, and the aggregate, here a sum of open amounts.

### 5.6 Resolution logic

What happens after matching. This is where most of the product value sits.

- Auto clear rules: which results clear with no human review, bounded by a value
  limit.
- Short payment reasons and the posting for each.
- Routing: which break type goes to which queue and owner.
- Residual treatment: what to do with the leftover when a receipt does not fully
  clear an invoice.

### 5.7 Output and write back

What to produce and where to send it. For v1: the clearing entry, the invoices
knocked off, the residuals, and the export and dummy posting preview.

### 5.8 Versioning and audit

Every spec is versioned. A change creates a new version. Each batch records which
spec version ran. This is what makes the whole thing auditable.

---

## 6. The natural language authoring layer

The user does not edit the spec by hand at first. They write instructions in a few
clear buckets, the model compiles them, and they review the result.

### 6.1 The buckets the user writes in

1. Documents to expect. How many sources, and what each one is.
2. Fields in each document. The columns and what they mean.
3. Rules to apply. How to match, on which fields, with what tolerance and which
   operators.
4. How to handle specific cases. Short pay, overpay, no match, many to one.
5. What to do with the output. What to post, what to export, what to flag.

These five buckets map one to one onto the spec in section 5. That is on purpose.
It gives the compiler a fixed, known target.

### 6.2 The compile, review, run flow

1. The user writes the five buckets in plain language.
2. The model compiles them into a draft spec.
3. The system shows the spec back in a readable form, not raw code. Each rule is
   stated in a clear line, for example "match receipt amount to the sum of the
   customer's open invoices, within 1 rupee, oldest first."
4. The user approves, edits a bucket and recompiles, or rejects.
5. On approve, the spec is versioned and the deterministic runner uses it for every
   batch from then on.

### 6.3 What the compiler must do when it cannot comply

If an instruction needs a building block we do not have, the compiler states this
plainly and names the nearest thing it can do. It never silently substitutes a
different rule. This honesty is a feature, not a limit.

---

## 7. Data model and inputs

### 7.1 Bank statement

Columns vary by bank, so the extraction layer maps each bank format to the standard
fields. Standard fields: transaction date, value date, amount, direction,
counterparty name hint, counterparty account, narration, bank reference, and any
extra columns kept as is. We keep only credit lines, since those are receipts.

### 7.2 Open invoices

Pulled from the ERP. Fields: customer, invoice number, invoice date, due date,
gross amount, open amount, currency, payment terms, and tax and TDS details. The
pull window reaches a little wider than the statement date range, so a receipt can
still match an invoice raised just outside the window.

### 7.3 Customer master

Fields: customer name and known name variants, GSTIN, one or more bank accounts,
payment terms, default TDS rate, and any parent or group links. The bank account to
customer mapping grows over time as the person confirms new links.

### 7.4 Remittance advice

Optional, per receipt. Two supported forms in v1: text inside the narration, and a
PDF or email upload. The model reads it to learn which invoices the payment covers.

---

## 8. The matching pipeline

This runs every time a batch is processed.

### 8.1 Step 1: Extract and normalize

Read the statement into the standard shape. Apply the pre match transforms. Keep
credits only.

### 8.2 Step 2: Identify the counterparty

Work out who paid, in this order:

1. By the originating bank account against the customer master.
2. If that fails, by name or reference pulled from the narration, matched against
   the master with fuzzy text.
3. If a remittance advice exists, use the payer details in it.
4. If still unknown, mark the receipt as unidentified and send it to that queue.

Every confirmed new account to customer link is saved, so the next receipt from the
same account is known.

### 8.3 Step 3: Pull candidate invoices

For the identified customer, pull open and part open invoices in the wider window.
If the payer is a parent or group, include the linked entities.

### 8.4 Step 4: Match in layers

Run from cheapest and most certain to hardest and least certain. Stop as soon as a
layer gives a confident result.

1. Exact one to one. Receipt equals a single open invoice within tolerance.
2. Remittance guided. The remittance names the invoices, so match to exactly those.
3. Reference guided. Invoice numbers found in the narration point to specific
   invoices.
4. Subset search for the many to one case. Find the group of open invoices whose
   total equals the receipt within tolerance. Constrain hard: same customer only,
   open invoices only, prefer oldest first, cap the group size, and rank candidate
   groups by how close the total is and how well the dates line up. Never auto apply
   a guessed group above the value limit. Show the top candidates and let the person
   confirm.
5. Fuzzy. Last resort, for messy names and references, always low confidence.

### 8.5 Step 5: Score and bucket

Give each result a confidence number. Then place each receipt in one bucket:

- Auto matched, high confidence, within the auto clear value limit.
- Needs review, a match found but low or medium confidence.
- Short payment, a match found but the receipt is less than the matched invoices,
  with a residual to explain.
- Overpayment, the receipt is more than the matched invoices.
- Unmatched on the bank side, a receipt with no invoice found.
- Unmatched on the invoice side, an open invoice with no receipt, shown for context.
- Unidentified cash, the payer could not be worked out.

---

## 9. Short payment, handled properly

A short payment is not a failed match. It is a match found, with a gap to explain.
So it has its own flow and its own reasons.

1. Detect the gap. The matched invoices total more than the receipt.
2. Classify the cause:
   - TDS withheld by the customer. Check the gap against the expected TDS rate on
     the invoice. Very common in India.
   - Early payment discount the customer is entitled to per terms.
   - Bank charge.
   - Unexplained deduction or dispute.
3. Apply by cause:
   - TDS: knock off the invoice in full and book the TDS receivable to chase against
     Form 26AS later.
   - Valid discount: knock off in full and book the discount.
   - Bank charge: book the charge.
   - Unexplained: apply the cash in part, leave the invoice part open, and raise a
     deduction item with a reason code and an owner.

Treating short payment as one undifferentiated bucket is the main mistake to avoid.
Each cause posts differently.

---

## 10. Edge cases that must be handled

These are common, not rare. Leaving them out means the tool stalls in real use.

1. Many to one. Covered by remittance, references, and the subset search above.
2. Short payment. Covered in section 9.
3. Overpayment and advances. The receipt is more than invoiced, or pays for an
   invoice not yet raised. Book the extra as an advance or on account credit. It is
   its own state, not a failed match.
4. Unidentified cash. Money you cannot place does not vanish. It sits as unapplied
   cash, ages, and is worked over days. It needs a parked state with aging.
5. Date boundary cuts. A receipt may pay an invoice raised just outside the window.
   The invoice pull reaches wider than the statement window to avoid false no match.
6. Partial application across runs. A receipt that clears part of an invoice leaves
   that invoice part open. The tool owns invoice balance state across periods. Each
   run is not treated as fresh.
7. Duplicates and reversals. A bounced receipt that reverses, or a duplicate credit,
   should be detected and netted, not shown as new money.
8. Multiple banks and formats. Each bank statement looks different. The extraction
   layer maps each format to the standard fields. Design for many, support one first.

---

## 11. The resolution loop and learning

This is what turns a faster spreadsheet into a real product, and it is the edge
that compounds.

The tool watches how a person clears each break and stops asking the same question
next time. If the person tags a certain narration pattern as a bank charge once, the
next identical one clears itself. If the person links a new bank account to a
customer once, the next receipt from that account is known. The straight through
rate, the share of receipts that clear with no human touch, climbs every month.

The learning is stored as rules and links, not as a black box. So it stays
auditable and a person can see and edit what the tool has learned.

---

## 12. The screens

Two groups. Setup, used now and then. Run, used every day. The run screens are
where the time goes, so they get the most care.

### 12.1 Setup: reconciliation builder

The natural language authoring screen. The five buckets on one side. The compiled
spec, shown in readable lines, on the other. Approve, edit and recompile, or reject.
Shows the spec version and history.

### 12.2 Setup: master data and rules

Customer master, bank account to customer links, tolerances, TDS rates, discount
terms, the auto clear value limit, and write back settings. Also shows what the tool
has learned, with the option to edit or remove a learned rule.

### 12.3 Run: upload and start

Drop the bank statement, pick the bank account, set the date range, confirm the ERP
source, start the batch. Remittance files can be uploaded here too.

### 12.4 Run: batch summary

Counts and value by bucket, with value shown first, because one large break beats
fifty small ones. The straight through rate. A clear next action, for example
"approve 120 clean matches" or "review 18 breaks worth 4.2 lakh."

### 12.5 Run: match worklist

The core table. One row per receipt. Columns: date, payer, amount, status, matched
invoices, confidence, and a pass or fail flag on the business rules. Filter, group,
and sort, especially by value and by age. Bulk approve the high confidence rows in
one action.

### 12.6 Run: receipt detail and break workspace

Drill into one receipt. Shows the extracted bank fields, the identified payer, the
candidate invoices, each business rule shown as passed or failed, the gap and its
suspected cause, and the actions. The key requirement: show both sides together,
with the gap already worked out. Do not make the user eyeball two separate lists.

### 12.7 Run: force match and manual application

Search open invoices, pick one or many, split the receipt amount across them, set
the residual treatment. Used when the person overrides or completes a match by hand.

### 12.8 Run: deductions and disputes queue

Short pays and disputes with reason codes, owners, and aging. A place to track the
gap to closure.

### 12.9 Run: unidentified cash queue

Receipts that could not be placed, parked and aged, with tools to research and then
apply them later.

### 12.10 Run: posting preview and audit

The realistic dummy write back. Shows the exact clearing entry, the invoices knocked
off, and the residuals, as they would be posted to the ERP. A confirm step before it
"posts." Plus the audit log: every action, who did it, and when.

---

## 13. Write back to the ERP

Live posting is out of scope for v1. But the dummy must be realistic. The posting
preview shows the full payload: the clearing entry, the invoices being knocked off,
the residual treatment, and the resulting open balances. When a client signs up
later, the real integration swaps the endpoint for the same payload. The dummy is
built so the switch to live is small.

---

## 14. Controls and audit

Posting financial entries usually needs maker and checker. So:

- The auto clear value limit is set by the user. Below it, high confidence matches
  clear with no review. Above it, a person must approve.
- Every action leaves an audit record: who, what, when, and which spec version ran.
- Learned rules are visible and editable, never hidden.

This is what lets the tool pass an audit, not just run fast.

---

## 15. Where the model runs versus where the engine runs

A clear line, restated so the team builds it right.

- The model runs at authoring time, to compile instructions into a spec.
- The model runs at run time only for reading messy text: remittance extraction,
  payer name resolution, and drafting break notes and customer queries.
- The deterministic engine makes every match decision, runs every business rule, and
  produces every posting. No model in the match path.

---

## 16. Suggested tech approach

Notes for the team, not hard rules.

- Building blocks and the runner: a clear backend service, with each operator and
  each resolution action as a tested unit. Subset search needs care on performance,
  so cap group size and short circuit early.
- The spec: a structured, versioned object stored as data, readable by both people
  and the runner.
- The compiler: a model call that outputs the spec object, checked against the known
  building blocks before it is shown to the user.
- Run time model tasks: separate model calls for remittance reading, name
  resolution, and drafting, kept out of the match path.
- Front end: follow the Aistra design system for a consistent look across demos.
- Use the existing Claude Code workflow and design tokens so the build stays
  deterministic and on brand.

---

## 17. Build phases

1. Phase 1: building blocks and the runner. Operators, subset search, fuzzy match,
   tolerance, resolution actions, the spec format, and the deterministic runner.
   Cash application logic only.
2. Phase 2: the pipeline and the run screens. Extract, identify, pull, match,
   bucket, and the worklist, detail, force match, and queue screens.
3. Phase 3: short pay reasons, edge cases, and the learning loop.
4. Phase 4: the natural language authoring layer and the reviewed spec.
5. Phase 5: the realistic dummy write back and the audit and control features.
6. Phase 6: polish, demo data, and a full end to end run on sample data.

Building blocks come before the natural language layer, for the reason in section
3.4.

---

## 18. Success metrics

- Straight through rate: the share of receipts that clear with no human touch. The
  headline number. It should rise over time as the tool learns.
- Time to clear a batch, compared with the manual baseline.
- Match accuracy: how often a person agrees with the tool's match on review.
- Value cleared without review, kept inside the control limit.
- Unidentified cash aging, which should trend down.

---

## 19. Assumptions and open questions

Assumptions:

- Receipts are incoming, matched to open customer invoices. Confirmed.
- The ERP can give open invoices and accept a clearing entry later. To confirm with
  a real client.
- Remittance, where it exists, is in the narration or in a PDF or email.

Open questions to settle during the build:

- Which one rich remittance form to support first, PDF or email. Recommend PDF, as
  it is the most common attachment.
- The default auto clear value limit for the demo.
- Sample data: we need a realistic bank statement, an open invoice set, a customer
  master, and a few remittance files to make the demo land.

---

## 20. The one line to remember

Build the building blocks first, let plain instructions compile into a reviewed
spec, run that spec the same way every time, and put almost all the product value
into the screen where a person works the breaks.
