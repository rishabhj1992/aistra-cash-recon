# AP Analytics — Component & Data API (read before building any page)

A page is a default-exported React component in `src/pages/`. It must look and
behave like `src/pages/ApOperations.jsx` (the reference). Use ONLY the components
and data below. Never write hex colors, arbitrary px values, default Tailwind
palette classes (bg-blue-500, text-gray-400), or hand-set fonts. Use the theme
component classes and the helpers here. Inline `style` is allowed for layout
(flex/grid/gap/width) and may reference CSS vars like `var(--c1)`, `var(--s-4)`,
`var(--text-muted)` — but NEVER a raw hex or px color.

## Page skeleton (copy this)

```jsx
import { useMemo, useState } from "react";
import { PageHeader, Section, KpiCard, ChartCard, StatusBadge, Badge, StatusTiles, NeedsBadge } from "../components/ui";
import { FilterBar } from "../components/FilterBar";
import { DataTable } from "../components/DataTable";
import { AreaChart, BarChart, GroupedBar, MultiLine, Donut, Gauge, Sparkline, MiniBar, Bubble, Waterfall, Heatmap, HBarList, CHART_COLORS } from "../components/charts";
import { useFilteredInvoices } from "../contexts/FilterContext";
import { useDrawer } from "../contexts/DrawerContext";
import { fmtMoney, fmtInt, fmtPct, fmtDuration, fmtDate } from "../lib/format";

export default function MyDashboard() {
  const invoices = useFilteredInvoices();      // already filtered by the global FilterBar
  const { openInvoice } = useDrawer();         // openInvoice(invoiceId) opens the global drawer
  const data = useMemo(() => ({ /* aggregate here */ }), [invoices]);
  return (
    <>
      <PageHeader title="…" sub="…" />
      <FilterBar />                              {/* every business dashboard shows this */}
      <div className="grid g4 section"> … KpiCards … </div>
      <div className="two-col section"> … ChartCards … </div>
    </>
  );
}
```

## Layout classes (from the theme — use these, do not invent layouts)
- `grid g4` / `g3` / `g2` — equal columns, responsive (collapse on small screens).
- `two-col` — two equal columns, stacks under 1024px. Great for chart pairs.
- `section` — adds bottom margin between blocks. Put it on each row.
- Cards use `ChartCard`; KPI cards use `KpiCard`. Never raw `<div class="card">` for charts.

## Components

### PageHeader({ title, sub, actions, badge })
Top of every page. `actions` = right-side buttons. `badge` = e.g. a "preview" Badge next to the title.

### Section({ title, children, actions })
A titled block (uppercase section title). Use for drill-down tables.

### KpiCard({ label, value, delta, deltaDir, spark, variant, onClick, sub, suffix, hint })
- `variant`: "metric" (default, big number card), "stat" (compact), "kpi" (uppercase label).
- `value` is a preformatted string (use fmt* helpers). `delta` number → renders +/-% with arrow; pass `deltaDir="down"` to force red-down.
- `spark` = array of numbers → mini sparkline in the corner.
- `onClick` makes it a drill-down (cursor + hover lift). Use to open a filtered table (see drill-down pattern).
- `sub` = small caption under the value.

### ChartCard({ title, subtitle, actions, state, onRetry, needs, height, footer, children })
Wrapper for every chart/panel. `state`: "ready" | "loading" | "empty" | "error".
Pass `state={invoices.length ? "ready" : "empty"}` so the empty state shows when filtered to nothing.
`needs="master data"` or `needs="SAP read-back"` shows the small honesty badge in the header (PRD §6.3, §6.4).
Put the chart as `children`.

### StatusTiles({ tiles })  — tiles: [{ label, value, tone, sub }]
4-up status tiles with a colored dot. `tone`: "success" | "warning" | "danger" | "info".
Use for "System health" and "Compliance posture".

### Badges
- `<StatusBadge status={inv.status} sm />` — Posted/Pending Approval/In Process/On Hold/Rejected.
- `<SeverityBadge severity="P1" />` — alert severity (import from ui).
- `<Badge tone="success|warning|danger|info|neutral" sm>text</Badge>`.
- `<NeedsBadge kind="master data" />` — also auto-rendered by ChartCard `needs` prop.

### DataTable({ columns, rows, pageSize, onRowClick, emptyText, tools, initialSort, minWidth })
- `columns`: `[{ key, label, align, num, render(row), accessor(row), sortable, strong, width }]`
  - `num: true` (or `align:"right"`) right-aligns with tabular figures. Use for money/counts.
  - `render(row)` returns JSX for the cell. For money use `fmtMoney(row.amount)`; wrap IDs in `<span className="mono">`.
  - `sortable: true` adds a sortable header.
- `onRowClick={(r)=>openInvoice(r.id)}` — open the invoice drawer on row click.
- `pageSize` default 10. Pagination + sorting are built in.

### Charts (themed SVG, colors auto-adapt to light/dark)
All take data arrays of `{ label, value }` unless noted. Colors default to `CHART_COLORS` (c1..c6) — pass `color="var(--c2)"` to override. Pass `fmt` to format axis/values, e.g. `fmt={fmtInt}` or `fmt={(v)=>`${v}h`}`.
- `AreaChart({ data, height, color, fmt, forecastFrom })` — area over time. `forecastFrom` = index where the forecast band starts (Forecasting).
- `BarChart({ data, height, color, fmt, onSelect, selected })` — vertical bars. `onSelect(d)` for drill-down.
- `GroupedBar({ data, series, height, fmt })` — data: `[{label, [key]:value}]`, series: `[{key,name,color}]`.
- `MultiLine({ series, height, fmt })` — series: `[{name, color, points:[{label,value}]}]`. Has a legend.
- `Donut({ data, centerValue, centerLabel, onSelect })` — data: `[{label,value,color?}]`. Renders its own legend.
- `Gauge({ value, max, target, label, suffix, color })` — clean semicircle gauge. `value` 0..max (default 100). `target` draws a tick and a "target N" caption. Keep `max` sensible (e.g. for a cycle-time gauge use max ≈ 2× target).
- `BarChart` now auto-rotates/truncates x labels when there are many or long categories — safe to pass up to ~10 categories. It also draws value labels when ≤12 bars.
- `Sparkline({ data, color })` / `MiniBar({ data, color })` — tiny inline charts (data = numbers).
- `Bubble({ data, xLabel, yLabel, fmtX, fmtY, onSelect })` — data: `[{x,y,r,label,color?}]`. (Vendor quality: x=volume, y=exception rate, r=spend.)
- `Waterfall({ data, fmt })` — data: `[{label,value,type:"start"|"pos"|"neg"|"total"}]`. type colors: start/total blue, pos green, neg red.
- `Heatmap({ rows, cols, values, fmt })` — rows/cols = string[], values = number[rows][cols]. Higher = greener.
- `HBarList({ data, max, fmt, color, onSelect, selected })` — horizontal labelled bars (great for top-N lists, leaderboards, rule breakdowns).

## Data

### Filtered invoices + period-over-period (USE THIS for KPI deltas)
`const invoices = useFilteredInvoices();` returns invoices matching the global FilterBar.
`const prior = usePriorInvoices();` (from "../contexts/FilterContext") returns the invoices in the **immediately preceding window of equal length** — use it to compute REAL deltas. Never hardcode a delta number.
`import { deltaPct } from "../contexts/FilterContext"` → `deltaPct(currentMetric, priorMetric)` returns the % change (rounded) or `null` when there's no prior basis. Pass the result straight to `KpiCard delta={...}`; when it's `null`, omit the delta (the card shows `sub` instead). For "lower is better" metrics (missed discounts, cycle time, exceptions) pass `deltaDir={value <= prior ? "down" : "up"}` so the arrow color reads correctly, or just let the sign drive it.
`const { window } = useFilters();` gives `{start, end}` Dates of the active range if you need them.

Each invoice (note added fields `stageActors`, `stageActions`):
```
id, invoiceNumber, vendorId, vendorName, entity, entityName, category, amount, taxAmount,
currency:"USD", invoiceDate, receivedAt, postedAt, status, stage,
stageTimestamps:{capture,extract,validate,approve,post}, cycleHours (null if not posted),
stageHours:{...}, editedFields:[], cleanPass:bool, hadBackAndForth:bool,
rulesPassed:int, rulesFailed:[ruleId], ruleResults:[{ruleId,name,passed,detail}],
confidenceByField:{field:0..1}, avgConfidence, assignedReviewer, approver, approverLimit,
dueDate, paidDate (null if unpaid), discountPct, discountByDays, discountCaptured, postHour,
flags:{duplicate,rateVariance,taxError,poVariance,offContract,splitInvoice,sodViolation,
  bankChange,timingAnomaly,amountAnomaly,lowConfidence,reprocessed,reclassified},
lineItems:[{id,description,quantity,unitPrice,amount,glAccount,poNumber}]
```
`status` ∈ {Posted, Pending Approval, In Process, On Hold, Rejected}.

### Other data (import from "../data/store")
- `VENDORS` — `{id,name,tier,isNew,country,exceptionRate,onTimeSubmissionRate,bankDetailChangedAt,preferredCategory,totalSpend,invoiceCount,exceptions}`
- `vendorById`, `invoiceById` — lookup maps.
- `NOW` — the fixed "today" Date for relative-time math (import from "../data/store" or "../data/generate").

### Selectors (import from "../data/selectors") — pass them `invoices`
`median, sum, mean, pct, volumeOverTime(inv,{weekly}), cycleTimeByStage, cycleTimeTrend,
cleanPassRate, businessRulePassRate, ruleFailureBreakdown, agingBuckets, throughputByReviewer,
spendByVendor(inv, topN), byCategory(inv, fn), statusCounts, payablesAging`.

### Constants (import from "../data/constants")
`CATEGORIES, ENTITIES, STAGES, STAGE_LABELS, RULES, SEVERITY, ALERT_TYPES, ALERT_CATEGORIES,
KPI_TARGETS, MANUAL_COST_PER_INVOICE`.

### Formatting (import from "../lib/format")
`fmtMoney(n,{compact,currency,dp}), fmtInt, fmtNum(n,dp), fmtPct(n,dp), fmtDuration(hours),
fmtDate, fmtDateShort, fmtDateTime, relTime, fmtDelta`. Negatives render in brackets via fmtMoney.

## Alerts (Alert Center only)
`import { useAlerts } from "../contexts/AlertContext"` → `{ alerts, markActioned, dismiss, openCount }`.
`import { AlertRow, AlertDetail } from "../components/AlertItem"`.
- `<AlertRow alert={a} onClick={...} active={bool} />` — list row.
- `<AlertDetail alert={a} onAction={markActioned} onDismiss={dismiss} />` — full anatomy with Open-invoice button.
Each alert: `{id,type,category,severity:"P1".."P4",title,summary,triggerReason,relatedInvoiceId,
relatedVendorId,relatedLabel,amountAtRisk,createdAt,status:"open"|"actioned"|"dismissed",recommendedAction}`.

## Toast (Configuration save buttons, exports)
`import { useToast } from "../contexts/ToastContext"` → `const { toast } = useToast(); toast("Saved")`.

## Form controls (Configuration)
`import { Select, Toggle, TextField, SegControl, Field, CheckRow } from "../components/controls"`.
- `<Select value onChange options=[{value,label}] searchable width />`
- `<Toggle on onChange label />`
- `<TextField value onChange placeholder type num width />`
- `<Field label hint full>{control}</Field>` — use inside `<div className="form-grid">`.
Tabs: use theme `tabs`/`tab` classes. Each tab ends with `<div className="form-actions"><button className="btn ghost">Cancel</button><button className="btn primary" onClick={()=>toast("Saved")}>Save changes</button></div>`.

## Rules to pass review
- One `btn primary` per view. Calm neutral KPI cards. Hairline borders (cards), shadows only on overlays.
- Numbers right-aligned, tabular, negatives in brackets. Money via fmtMoney.
- Every chart inside a ChartCard with a title; charts show value labels/axis.
- Must work in dark mode (it will, if you only use tokens/classes).
- No hex, no arbitrary px color, no default Tailwind palette class, no hand-set font-family.
