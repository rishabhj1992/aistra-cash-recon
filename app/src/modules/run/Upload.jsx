import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { UploadCloud, FileText, Paperclip, Database, Check } from "lucide-react";
import { PageHeader, Section, Card, Badge } from "../../components/ui";
import { useEngine } from "../../contexts/EngineContext";
import { STATEMENT, BANK_ACCOUNT, REMITTANCES } from "../../data/store";
import { fmtRupee, fmtDateShort } from "../../lib/format";

export default function Upload() {
  const { run, spec } = useEngine();
  const nav = useNavigate();
  const [range] = useState({ from: "2026-06-09", to: "2026-06-14" });
  const credits = STATEMENT.filter((l) => l.direction === "credit");
  const debits = STATEMENT.filter((l) => l.direction === "debit");
  const remCount = Object.keys(REMITTANCES).length;

  const start = () => { run(); nav("/run/summary"); };

  return (
    <>
      <PageHeader
        title="Upload & start a batch"
        sub="Drop the bank statement, confirm the sources, and run the approved spec."
        badge={<Badge tone="neutral" sm>Spec v{spec.version}</Badge>}
        actions={<button className="btn primary" onClick={start}><Check size={15} /> Start batch</button>}
      />

      <div className="recon-split section">
        <Card title="Bank statement" subtitle={`${BANK_ACCOUNT.bank} · ${BANK_ACCOUNT.label}`}>
          <div className="dropzone" style={{ marginBottom: "var(--s-4)" }}>
            <UploadCloud size={26} style={{ margin: "0 auto var(--s-2)" }} />
            <div style={{ fontWeight: 600, color: "var(--text)" }}>HDFC_Statement_Jun2026.csv</div>
            <div style={{ fontSize: "var(--fs-xs)", marginTop: 2 }}>Loaded · {STATEMENT.length} lines · drag a new file to replace</div>
          </div>
          <div className="grid g3" style={{ gap: "var(--s-3)" }}>
            <Stat label="Credit lines" value={credits.length} sub="receipts to apply" />
            <Stat label="Debit lines" value={debits.length} sub="dropped, kept only credits" />
            <Stat label="Date range" value={`${fmtDateShort(range.from)}–${fmtDateShort(range.to)}`} sub="2026" />
          </div>
        </Card>

        <Card title="Sources for this run">
          <SourceRow icon={Database} title="Open invoices (ERP)" detail="18 open / part-open invoices pulled, window widened by 30 days" ok />
          <SourceRow icon={FileText} title="Customer master" detail="10 customers, names + variants, accounts, TDS rates, terms" ok />
          <SourceRow icon={Paperclip} title="Remittance advice" detail={`${remCount} PDF advice attached, plus narration-embedded references`} ok />
          <SourceRow icon={Database} title="ERP write-back target" detail="SAP S/4 — incoming payment clearing (preview only, no live post)" ok />
        </Card>
      </div>

      <Section title="Statement preview" sub="The bank's own columns. The spec mapping turns these into standard fields.">
        <div className="table-wrap">
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Txn date</th><th>Remitter</th><th>Remitter A/c</th><th>Narration</th>
                  <th>Dr/Cr</th><th className="num">Amount (INR)</th><th>UTR</th>
                </tr>
              </thead>
              <tbody>
                {STATEMENT.map((l) => (
                  <tr key={l.id}>
                    <td>{fmtDateShort(l.txnDate)}</td>
                    <td className="strong">{l.counterpartyHint}</td>
                    <td className="mono" style={{ fontSize: "var(--fs-xs)" }}>…{l.counterpartyAccount.slice(-6)}</td>
                    <td style={{ maxWidth: 280, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={l.narration}>{l.narration}</td>
                    <td><Badge tone={l.direction === "credit" ? "success" : "neutral"} sm>{l.direction === "credit" ? "Cr" : "Dr"}</Badge></td>
                    <td className="num">{fmtRupee(l.amount)}</td>
                    <td className="mono" style={{ fontSize: "var(--fs-xs)" }}>{l.bankRef}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>
    </>
  );
}

function Stat({ label, value, sub }) {
  return (
    <div className="stat">
      <div className="label">{label}</div>
      <div className="val">{value}</div>
      {sub && <div className="muted" style={{ fontSize: "var(--fs-2xs)", marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function SourceRow({ icon: I, title, detail, ok }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--s-3)", padding: "var(--s-3) 0", borderBottom: "var(--border)" }}>
      <span className="icon-btn" style={{ flex: "none", pointerEvents: "none" }}><I size={16} /></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: "var(--fs-sm)" }}>{title}</div>
        <div className="muted" style={{ fontSize: "var(--fs-xs)" }}>{detail}</div>
      </div>
      {ok && <Badge tone="success" sm>Ready</Badge>}
    </div>
  );
}
