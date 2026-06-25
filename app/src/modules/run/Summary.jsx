import { useNavigate } from "react-router-dom";
import { Play, ArrowRight, Layers, RefreshCw } from "lucide-react";
import { PageHeader, Section, KpiCard, Card, EmptyState, BucketBadge } from "../../components/ui";
import { HBarList, Donut } from "../../components/charts";
import { useEngine } from "../../contexts/EngineContext";
import { BUCKETS } from "../../engine/score";
import { fmtCompact, fmtRupee, fmtPct } from "../../lib/format";

export default function Summary() {
  const { batch, run } = useEngine();
  const nav = useNavigate();

  if (!batch) return <NoBatch onRun={() => { run(); }} />;

  const s = batch.summary;
  // value first: one large break beats fifty small ones (PRD §12.4)
  const bucketRows = Object.entries(s.by)
    .filter(([, v]) => v.count > 0)
    .map(([k, v]) => ({ key: k, label: BUCKETS[k].label, value: v.value, count: v.count, tone: BUCKETS[k].tone }))
    .sort((a, b) => b.value - a.value);

  const donut = bucketRows.map((r) => ({ label: r.label, value: r.count, color: toneColor(r.tone) }));
  const nextAction = pickNextAction(s, bucketRows);

  return (
    <>
      <PageHeader
        title="Batch summary"
        sub={`Spec v${batch.specVersion} · ${s.totalCount} receipts · ${s.nettedCount} netted out`}
        actions={<button className="btn ghost" onClick={run}><RefreshCw size={14} /> Re-run</button>}
      />

      <div className="grid g4 section">
        <KpiCard label="Straight-through rate" value={fmtPct(s.stpRate * 100, 0)} sub={`${s.by.autoMatched.count} of ${s.totalCount} cleared with no touch`} tone="success" />
        <KpiCard label="Cleared value" value={fmtCompact(s.autoValue)} sub="auto-applied within limits" />
        <KpiCard label="Breaks to work" value={fmtCompact(s.breakValue)} sub={`${s.breakCount} receipts need a person`} tone="warning" />
        <KpiCard label="Open invoices left" value={fmtCompact(s.openInvoiceValue)} sub={`${s.openInvoiceCount} with no receipt yet`} />
      </div>

      {/* the one clear next action */}
      <div className="section">
        <Card>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--s-4)", flexWrap: "wrap" }}>
            <span className="icon-btn" style={{ pointerEvents: "none", flex: "none" }}><Layers size={18} /></span>
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontWeight: 600 }}>{nextAction.title}</div>
              <div className="muted" style={{ fontSize: "var(--fs-sm)" }}>{nextAction.sub}</div>
            </div>
            <button className="btn primary" onClick={() => nav(nextAction.to)}>{nextAction.cta} <ArrowRight size={15} /></button>
          </div>
        </Card>
      </div>

      <div className="recon-split section">
        <Card title="Value by bucket" subtitle="Value first. Work the big breaks before the small ones.">
          <HBarList data={bucketRows.map((r) => ({ label: r.label, value: r.value, color: toneColor(r.tone) }))} fmt={fmtRupee} />
        </Card>
        <Card title="Receipts by bucket" subtitle={`${s.totalCount} receipts placed`}>
          <Donut data={donut} centerValue={s.totalCount} centerLabel="receipts" />
        </Card>
      </div>

      <Section title="The buckets" sub="Every receipt lands in exactly one. Click through to the worklist to work them.">
        <div className="grid g3">
          {bucketRows.map((r) => (
            <div key={r.key} className="card clickable card-pad" onClick={() => nav(`/run/worklist?bucket=${r.key}`)}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <BucketBadge bucket={r.key} label={r.label} />
                <span className="num" style={{ fontWeight: 600 }}>{r.count}</span>
              </div>
              <div className="num" style={{ fontSize: "var(--fs-xl)", fontWeight: 600 }}>{fmtRupee(r.value)}</div>
              <div className="muted" style={{ fontSize: "var(--fs-xs)", marginTop: 4, lineHeight: 1.45 }}>{BUCKETS[r.key].desc}</div>
            </div>
          ))}
        </div>
      </Section>

      {batch.netted.length > 0 && (
        <Section title="Netted out" sub="Duplicates and bounced reversals are removed so they are not counted as new money. Shown here so a person can audit and undo a netting if it is wrong.">
          <div className="table-wrap"><div className="table-scroll">
            <table className="table" style={{ minWidth: 640 }}>
              <thead><tr><th>UTR</th><th>Payer</th><th className="num">Amount</th><th>Type</th><th>Why netted</th></tr></thead>
              <tbody>
                {batch.netted.map((n) => (
                  <tr key={n.bankRef}>
                    <td className="mono" style={{ fontSize: "var(--fs-xs)" }}>{n.bankRef}</td>
                    <td className="strong">{n.counterpartyHint}</td>
                    <td className="num">{fmtRupee(n.amount)}</td>
                    <td><span className="badge neutral sm">{n.flag}</span></td>
                    <td className="muted" style={{ fontSize: "var(--fs-xs)" }}>{n.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        </Section>
      )}
    </>
  );
}

function toneColor(t) {
  return { success: "var(--success)", warning: "var(--warning)", danger: "var(--danger)", info: "var(--info)", neutral: "var(--n-400)" }[t] || "var(--c1)";
}

function pickNextAction(s, rows) {
  if (s.by.autoMatched.count) return { title: `Approve ${s.by.autoMatched.count} clean auto-matches`, sub: `${fmtRupee(s.autoValue)} cleared with no human touch, ready to confirm in bulk.`, cta: "Open worklist", to: "/run/worklist?bucket=autoMatched" };
  return { title: "Review the breaks", sub: `${s.breakCount} receipts worth ${fmtRupee(s.breakValue)} need a person.`, cta: "Open worklist", to: "/run/worklist" };
}

function NoBatch({ onRun }) {
  return (
    <>
      <PageHeader title="Batch summary" sub="Run a batch to see the result." />
      <EmptyState icon={Play} title="No batch run yet" hint="Upload a statement and start a batch, or run the demo statement now." action={<button className="btn primary" onClick={onRun}><Play size={15} /> Run demo batch</button>} />
    </>
  );
}
