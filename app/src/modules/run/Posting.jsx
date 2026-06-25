import { useMemo, useState } from "react";
import { FileCheck, ShieldCheck, Send, Check } from "lucide-react";
import { PageHeader, Section, Card, Badge, EmptyState, KpiCard } from "../../components/ui";
import { useEngine, MAKER, CHECKER } from "../../contexts/EngineContext";
import { fmtMoney, fmtRupee, fmtDateTime, fmtDate } from "../../lib/format";

export default function Posting() {
  const { batch, effective, buildPostingFor, logAudit, audit, notify } = useEngine();
  const [posted, setPosted] = useState(false);

  const postable = useMemo(() => {
    if (!batch) return [];
    return batch.results.map(effective).filter((r) => (r.bucket === "autoMatched" || r.decision?.cleared) && r.identity?.customer);
  }, [batch, effective]);

  const [activeId, setActiveId] = useState(null);
  const active = postable.find((r) => r.id === activeId) || postable[0];

  if (!batch) return <EmptyState icon={FileCheck} title="No batch run yet" hint="Run and clear receipts to build a posting." />;

  const payload = active ? buildPostingFor(active, active.identity.customer) : null;
  const totalValue = postable.reduce((s, r) => s + r.receipt.amount, 0);

  const post = () => {
    setPosted(true);
    // checker confirms; the maker who cleared cannot be the checker (PRD §14)
    logAudit({ category: "Post", action: "Posting confirmed by checker", actor: CHECKER, role: "Checker", detail: `${postable.length} clearing entries, ${fmtRupee(totalValue)}, cleared by maker ${MAKER}`, after: "SAP S/4 (preview, not live)" });
    notify(`${postable.length} entries posted by checker ${CHECKER}`);
  };

  return (
    <>
      <PageHeader
        title="Posting & audit"
        sub="The exact payload that would post to the ERP. A realistic preview, not a live write back."
        badge={<Badge tone="info" sm>Preview only</Badge>}
        actions={<button className={`btn primary${posted ? " disabled" : ""}`} disabled={posted} onClick={post}>{posted ? <><Check size={15} /> Staged</> : <><Send size={15} /> Confirm & post ({postable.length})</>}</button>}
      />

      <div className="grid g4 section">
        <KpiCard label="Entries to post" value={postable.length} sub="cleared receipts" />
        <KpiCard label="Value" value={fmtRupee(totalValue)} sub="across all entries" />
        <KpiCard label="Target" value="SAP S/4" sub="incoming payment clearing" />
        <KpiCard label="Status" value={posted ? "Staged" : "Pending"} sub={posted ? "would post on a live connection" : "confirm to stage"} tone={posted ? "success" : "warning"} />
      </div>

      <div className={`banner ${posted ? "success" : "info"} section`}>
        {posted ? <Check size={16} /> : <ShieldCheck size={16} />}
        <div>
          {posted
            ? <>Confirmed by checker <b>{CHECKER}</b>. On a live connection these {postable.length} entries would post now. The audit log records maker, checker, and the spec version.</>
            : <>Maker/checker control: the maker <b>{MAKER}</b> cleared these receipts; a different checker (<b>{CHECKER}</b>) must confirm the post. One person cannot do both.</>}
        </div>
      </div>

      <div className="recon-split section">
        <Card title="Cleared receipts" subtitle="Pick one to see its clearing entry" pad={false}>
          <div className="table-scroll" style={{ maxHeight: 420, overflowY: "auto" }}>
            <table className="table" style={{ minWidth: 0 }}>
              <tbody>
                {postable.map((r) => (
                  <tr key={r.id} className={active?.id === r.id ? "on" : ""} style={{ cursor: "pointer" }} onClick={() => setActiveId(r.id)}>
                    <td className="strong">{r.identity.customer.name}</td>
                    <td className="num">{fmtRupee(r.receipt.amount)}</td>
                    <td>{r.shortPay ? <Badge tone="warning" sm>{r.shortPay.reason}</Badge> : <Badge tone="success" sm>Clean</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {payload && (
          <Card title="Clearing entry" subtitle={`${payload.docType} · value date ${fmtDate(payload.valueDate)}`}>
            <table className="table" style={{ minWidth: 0 }}>
              <thead><tr><th>Account</th><th>Dr/Cr</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {payload.lines.map((l, i) => (
                  <tr key={i}>
                    <td>{l.account}<div className="muted" style={{ fontSize: "var(--fs-2xs)" }}>{l.ref}</div></td>
                    <td><Badge tone={l.dc === "Dr" ? "info" : "neutral"} sm>{l.dc}</Badge></td>
                    <td className="num">{fmtMoney(l.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: "var(--s-3)", fontSize: "var(--fs-xs)" }}>
              <ShieldCheck size={14} style={{ color: payload.balanced ? "var(--success)" : "var(--danger)" }} />
              <span className={payload.balanced ? "" : "muted"} style={{ color: payload.balanced ? "var(--success)" : undefined, fontWeight: 600 }}>{payload.balanced ? "Balanced" : "Not balanced"}</span>
            </div>

            <div className="section-title" style={{ marginTop: "var(--s-5)" }}>Invoices knocked off</div>
            <table className="table" style={{ minWidth: 0 }}>
              <thead><tr><th>Invoice</th><th className="num">Was open</th><th className="num">Applied</th><th className="num">Now open</th></tr></thead>
              <tbody>
                {payload.knockOffs.map((k, i) => (
                  <tr key={i}>
                    <td className="mono" style={{ fontSize: "var(--fs-xs)" }}>{k.invoiceNumber}</td>
                    <td className="num">{fmtRupee(k.wasOpen)}</td>
                    <td className="num">{fmtRupee(k.applied)}</td>
                    <td className={`num ${k.nowOpen > 0 ? "neg" : "pos"}`}>{fmtRupee(k.nowOpen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {payload.residual > 0 && <div className="alert warning" style={{ marginTop: "var(--s-3)" }}><div><div className="at">Residual {fmtRupee(payload.residual)}</div><div className="ab">Left open as a deduction to recover.</div></div></div>}
          </Card>
        )}
      </div>

      <Section title="Audit log" sub="Every action: who, what, when, and which spec version ran. This is what lets the tool pass an audit.">
        <Card pad={false}>
          <div style={{ padding: "var(--s-5)" }}>
            {audit.length === 0 ? <div className="muted" style={{ fontSize: "var(--fs-sm)" }}>No actions yet.</div> : audit.map((e) => (
              <div className="audit-event" key={e.id}>
                <span className="adot" style={{ background: catColor(e.category) }} />
                <div>
                  <div className="audit-top">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "var(--fs-sm)" }}>{e.action}</div>
                      <div className="muted" style={{ fontSize: "var(--fs-xs)" }}>{e.detail}</div>
                    </div>
                    <div className="audit-meta">
                      {fmtDateTime(e.at)}<br />
                      <span style={{ fontSize: "var(--fs-2xs)" }}>{e.actor}{e.role ? ` (${e.role})` : ""} · spec v{e.specVersion}</span>
                    </div>
                  </div>
                  <span className="audit-cat" style={{ background: catTint(e.category), color: catColor(e.category), marginTop: 6, display: "inline-flex" }}>{e.category}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </Section>
    </>
  );
}

function catColor(c) {
  return { Run: "var(--info)", Clear: "var(--success)", Manual: "var(--c5)", Learn: "var(--brand)", Spec: "var(--c3)", Post: "var(--warning)", Control: "var(--c2)" }[c] || "var(--n-400)";
}
function catTint(c) {
  // every category gets a tint derived from its colour, so the chip is always
  // colour-on-tint, never colour-on-grey (consistent treatment, dark-mode safe).
  return `color-mix(in srgb, ${catColor(c)} 14%, var(--surface))`;
}
