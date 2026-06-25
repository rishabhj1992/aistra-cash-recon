import { useMemo, useState } from "react";
import { HelpCircle, Search, Check } from "lucide-react";
import { PageHeader, Section, KpiCard, EmptyState, Card, Badge } from "../../components/ui";
import { useEngine } from "../../contexts/EngineContext";
import { CUSTOMERS } from "../../data/store";
import { fmtRupee, fmtDate, daysBetween } from "../../lib/format";
import { NOW } from "../../data/store";

export default function Unidentified() {
  const { batch, effective, applyManual, learnLink } = useEngine();
  const [active, setActive] = useState(null);

  const rows = useMemo(() => {
    if (!batch) return [];
    return batch.results.map(effective)
      .filter((r) => r.bucket === "unidentified")
      .map((r) => ({ ...r, age: daysBetween(r.receipt.txnDate, NOW) }));
  }, [batch, effective]);

  if (!batch) return <EmptyState icon={HelpCircle} title="No batch run yet" hint="Run a batch to see unidentified cash." />;

  const value = rows.reduce((s, r) => s + r.receipt.amount, 0);

  return (
    <>
      <PageHeader title="Unidentified cash" sub="Money we cannot place yet. It is parked, aged, and worked over days. It never just vanishes." />

      <div className="grid g4 section">
        <KpiCard label="Unapplied receipts" value={rows.filter((r) => !r.decision?.cleared).length} sub={`${rows.length} this batch`} tone="danger" />
        <KpiCard label="Parked value" value={fmtRupee(value)} sub="sitting as unapplied cash" />
        <KpiCard label="Oldest age" value={`${Math.max(0, ...rows.map((r) => r.age))} days`} sub="aging since receipt" tone="warning" />
        <KpiCard label="Resolved" value={rows.filter((r) => r.decision?.cleared).length} sub="placed after research" tone="success" />
      </div>

      <Section title="Parked receipts">
        {rows.length === 0 ? <EmptyState icon={HelpCircle} title="No unidentified cash" hint="Every receipt found a payer." /> : (
          <div className="grid g2">
            {rows.map((r) => (
              <Card key={r.id} title={r.receipt.counterpartyHint} subtitle={`${fmtDate(r.receipt.txnDate)} · ${r.receipt.bankRef}`}
                actions={r.decision?.cleared ? <Badge tone="success" sm>Resolved</Badge> : <Badge tone="danger" sm>{r.age}d parked</Badge>}>
                <div className="kv"><span className="k">Amount</span><span className="v num strong">{fmtRupee(r.receipt.amount)}</span></div>
                <div className="kv"><span className="k">Remitter A/c</span><span className="v mono">…{r.receipt.counterpartyAccount.slice(-6)}</span></div>
                <div className="kv" style={{ borderBottom: "none" }}><span className="k">Why parked</span><span className="v" style={{ fontSize: "var(--fs-xs)", textAlign: "right", maxWidth: 220 }}>{r.identity?.evidence}</span></div>
                {!r.decision?.cleared && (
                  <button className="btn sm" style={{ marginTop: "var(--s-3)" }} onClick={() => setActive(active === r.id ? null : r.id)}><Search size={13} /> Research & apply</button>
                )}
                {active === r.id && <Research result={r} onResolve={(cust) => { learnLink(r.receipt.counterpartyAccount, cust.id, cust.name); applyManual(r.id, [], r.receipt.amount, `Identified as ${cust.name}, parked on account pending invoice`); setActive(null); }} />}
              </Card>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}

function Research({ result, onResolve }) {
  const [q, setQ] = useState("");
  const matches = CUSTOMERS.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) || c.nameVariants.some((v) => v.toLowerCase().includes(q.toLowerCase())));
  return (
    <div style={{ marginTop: "var(--s-3)", borderTop: "var(--border)", paddingTop: "var(--s-3)" }}>
      <div className="search" style={{ maxWidth: "none", marginBottom: "var(--s-2)" }}>
        <Search size={14} className="ico" />
        <input placeholder="Search the customer master" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      </div>
      <div style={{ maxHeight: 160, overflowY: "auto" }}>
        {matches.map((c) => (
          <div key={c.id} className="tree-item" style={{ cursor: "pointer", justifyContent: "space-between" }} onClick={() => onResolve(c)}>
            <span>{c.name}</span><span className="link" style={{ fontSize: "var(--fs-xs)" }}><Check size={12} /> Assign & learn</span>
          </div>
        ))}
        {matches.length === 0 && <div className="muted" style={{ fontSize: "var(--fs-xs)", padding: "var(--s-2)" }}>No customer matches.</div>}
      </div>
    </div>
  );
}
