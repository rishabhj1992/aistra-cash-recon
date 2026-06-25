import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Scissors } from "lucide-react";
import { PageHeader, Section, KpiCard, EmptyState, Badge } from "../../components/ui";
import { useEngine } from "../../contexts/EngineContext";
import { fmtRupee, fmtDateShort, daysBetween } from "../../lib/format";
import { NOW } from "../../data/store";

// reason -> owner + tone, used to route and colour the queue
const REASON = {
  Unexplained: { owner: "Deductions desk", tone: "danger" },
  Discount: { owner: "Sales ops", tone: "info" },
  TDS: { owner: "Tax team", tone: "warning" },
  BankCharge: { owner: "Treasury", tone: "neutral" },
};

export default function Deductions() {
  const { batch, effective } = useEngine();
  const nav = useNavigate();

  const rows = useMemo(() => {
    if (!batch) return [];
    return batch.results.map(effective)
      .filter((r) => r.bucket === "shortPay" || (r.shortPay && !r.shortPay.clearsFull))
      .map((r) => ({ ...r, age: daysBetween(r.receipt.txnDate, NOW), residual: r.shortPay?.residual || 0 }));
  }, [batch, effective]);

  if (!batch) return <EmptyState icon={Scissors} title="No batch run yet" hint="Run a batch to see deductions and disputes." />;

  const open = rows.filter((r) => !r.decision?.cleared);
  const totalResidual = rows.reduce((s, r) => s + (r.residual || 0), 0);

  return (
    <>
      <PageHeader title="Deductions & disputes" sub="Short pays that did not clear in full. Track the gap to closure with a reason and an owner." />

      <div className="grid g4 section">
        <KpiCard label="Open deductions" value={open.length} sub={`${rows.length} total this batch`} tone="warning" />
        <KpiCard label="Value short-paid" value={fmtRupee(rows.reduce((s, r) => s + r.receipt.amount, 0))} sub="cash received against these" />
        <KpiCard label="Residual to recover" value={fmtRupee(totalResidual)} sub="left open after part-apply" tone="danger" />
        <KpiCard label="Oldest age" value={`${Math.max(0, ...rows.map((r) => r.age))} days`} sub="since the receipt landed" />
      </div>

      <Section title="Queue" sub="Click a row to open the break workspace.">
        {rows.length === 0 ? <EmptyState icon={Scissors} title="No short pays" hint="Every matched receipt cleared in full." /> : (
          <div className="table-wrap">
            <div className="table-scroll">
              <table className="table" style={{ minWidth: 820 }}>
                <thead><tr><th>Payer</th><th>Reason</th><th>Owner</th><th className="num">Receipt</th><th className="num">Residual</th><th className="num">Age</th><th>Status</th></tr></thead>
                <tbody>
                  {rows.map((r) => {
                    const meta = REASON[r.shortPay?.reason] || { owner: "Cash team", tone: "neutral" };
                    return (
                      <tr key={r.id} style={{ cursor: "pointer" }} onClick={() => nav(`/run/receipt/${r.id}`)}>
                        <td className="strong">{r.identity?.customer?.name}</td>
                        <td><Badge tone={meta.tone} sm>{r.shortPay?.reason}</Badge></td>
                        <td className="muted" style={{ fontSize: "var(--fs-xs)" }}>{meta.owner}</td>
                        <td className="num">{fmtRupee(r.receipt.amount)}</td>
                        <td className="num neg">{r.residual ? fmtRupee(r.residual) : "—"}</td>
                        <td className="num">{r.age}d</td>
                        <td>{r.decision?.cleared ? <span className="status-dot success" style={{ fontSize: "var(--fs-xs)" }}>resolved</span> : <span className="status-dot warning" style={{ fontSize: "var(--fs-xs)" }}>open</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Section>
    </>
  );
}
