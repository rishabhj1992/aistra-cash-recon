import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Check, ArrowUpDown, Filter } from "lucide-react";
import { PageHeader, Section, EmptyState, BucketBadge, Confidence, IconCheck } from "../../components/ui";
import { useEngine } from "../../contexts/EngineContext";
import { BUCKETS } from "../../engine/score";
import { fmtRupee, fmtDateShort, daysBetween } from "../../lib/format";
import { NOW } from "../../data/store";

export default function Worklist() {
  const { batch, run, effective, clearReceipts } = useEngine();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const bucket = params.get("bucket") || "all";
  const [sort, setSort] = useState({ key: "amount", dir: "desc" });
  const [sel, setSel] = useState(new Set());

  const rows = useMemo(() => {
    if (!batch) return [];
    let r = batch.results.map(effective);
    if (bucket !== "all") r = r.filter((x) => x.bucket === bucket);
    r = [...r].sort((a, b) => {
      const dir = sort.dir === "asc" ? 1 : -1;
      if (sort.key === "amount") return (a.receipt.amount - b.receipt.amount) * dir;
      if (sort.key === "confidence") return (a.confidence - b.confidence) * dir;
      if (sort.key === "date" || sort.key === "age") return (new Date(a.receipt.txnDate) - new Date(b.receipt.txnDate)) * dir;
      return 0;
    });
    return r;
  }, [batch, bucket, sort, effective]);

  const counts = useMemo(() => {
    if (!batch) return { all: 0 };
    const c = { all: batch.results.length };
    for (const r of batch.results) c[r.bucket] = (c[r.bucket] || 0) + 1;
    return c;
  }, [batch]);

  if (!batch) return (
    <>
      <PageHeader title="Match worklist" sub="Run a batch to populate the worklist." />
      <EmptyState title="No batch run yet" hint="Run a batch to populate the worklist." action={<button className="btn primary" onClick={run}>Run demo batch</button>} />
    </>
  );

  // undecided rows that can be approved together: the clean auto-matches and the
  // review queue (so a person can clear a triaged batch in one action).
  const bulkable = rows.filter((r) => (r.bucket === "autoMatched" || r.bucket === "needsReview") && !r.decision?.cleared);
  const allBulkSelected = bulkable.length > 0 && bulkable.every((r) => sel.has(r.id));

  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => setSel(() => allBulkSelected ? new Set() : new Set(bulkable.map((r) => r.id)));
  const bulkApprove = () => { clearReceipts([...sel], "Bulk approved from worklist"); setSel(new Set()); };

  const setBucket = (b) => { setParams(b === "all" ? {} : { bucket: b }, { replace: true }); setSel(new Set()); };

  const sortBtn = (key, label) => (
    <button className="th-sort" onClick={() => setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" }))}>
      {label} <ArrowUpDown size={11} className="dir" />
    </button>
  );

  return (
    <>
      <PageHeader
        title="Match worklist"
        sub="One row per receipt. Filter by bucket, sort by value or age, bulk-approve the clean rows."
        actions={sel.size > 0 ? <button className="btn primary" onClick={bulkApprove}><Check size={15} /> Approve {sel.size} selected</button> : null}
      />

      <div className="filterbar section" style={{ gap: "var(--s-2)" }}>
        <span className="fl"><Filter size={13} /> Bucket</span>
        <Pill on={bucket === "all"} onClick={() => setBucket("all")}>All <b>{counts.all}</b></Pill>
        {Object.keys(BUCKETS).filter((k) => counts[k]).map((k) => (
          <Pill key={k} on={bucket === k} onClick={() => setBucket(k)}>{BUCKETS[k].label} <b>{counts[k]}</b></Pill>
        ))}
      </div>

      <div className="table-wrap">
        <div className="table-tools">
          <span className="muted" style={{ fontSize: "var(--fs-sm)" }}>{rows.length} receipt{rows.length === 1 ? "" : "s"}</span>
          <div style={{ flex: 1 }} />
          {bulkable.length > 0 && (
            <button className="chip" onClick={toggleAll}>{allBulkSelected ? "Clear selection" : `Select ${bulkable.length} approvable`}</button>
          )}
        </div>
        <div className="table-scroll">
          <table className="table" style={{ minWidth: 880 }}>
            <thead>
              <tr>
                <th className="sel"></th>
                <th>{sortBtn("date", "Date")}</th>
                <th>Payer</th>
                <th className="num">{sortBtn("amount", "Amount")}</th>
                <th className="num">{sortBtn("age", "Age")}</th>
                <th>Status</th>
                <th>Matched invoices</th>
                <th>Rules</th>
                <th>{sortBtn("confidence", "Confidence")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const invoices = r.match?.invoices || [];
                const rulesPass = (r.rules || []).filter((x) => x.pass).length;
                const rulesTotal = (r.rules || []).length;
                const cleared = r.decision?.cleared || r.bucket === "autoMatched";
                return (
                  <tr key={r.id} className={sel.has(r.id) ? "on" : ""} onClick={() => nav(`/run/receipt/${r.id}`)} style={{ cursor: "pointer" }}>
                    <td className="sel" onClick={(e) => e.stopPropagation()}>
                      {(r.bucket === "autoMatched" || r.bucket === "needsReview") && !r.decision?.cleared
                        ? <span className={`check${sel.has(r.id) ? " on" : ""}`} onClick={() => toggle(r.id)}>{sel.has(r.id) && <Check size={12} />}</span>
                        : <span style={{ display: "inline-block", width: 18 }} />}
                    </td>
                    <td>{fmtDateShort(r.receipt.txnDate)}</td>
                    <td className="strong">{r.identity?.customer?.name || r.receipt.counterpartyHint}</td>
                    <td className="num">{fmtRupee(r.receipt.amount)}</td>
                    <td className="num">{daysBetween(r.receipt.txnDate, NOW)}d</td>
                    <td>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <BucketBadge bucket={r.bucket} label={BUCKETS[r.bucket].label} sm />
                        {r.decision?.cleared && r.bucket !== "autoMatched" && <span className="status-dot success" style={{ fontSize: "var(--fs-2xs)" }}>done</span>}
                      </span>
                    </td>
                    <td className="muted" style={{ fontSize: "var(--fs-xs)" }}>
                      {invoices.length ? invoices.map((i) => i.invoiceNumber).join(", ") : "—"}
                      {r.shortPay && <span> · <span style={{ color: "var(--warning)" }}>{r.shortPay.reason}</span></span>}
                    </td>
                    <td>{rulesTotal ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--fs-xs)" }}><IconCheck ok={rulesPass === rulesTotal} /> {rulesPass}/{rulesTotal}</span> : "—"}</td>
                    <td>{r.confidence > 0 ? <Confidence value={r.confidence} /> : <span className="muted">—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {rows.length === 0 && <div style={{ marginTop: "var(--s-5)" }}><EmptyState title="Nothing in this bucket" hint="Pick another bucket above." /></div>}
    </>
  );
}

function Pill({ on, onClick, children }) {
  return <button className={`pill${on ? " on" : ""}`} onClick={onClick} style={{ gap: 6 }}>{children}</button>;
}
