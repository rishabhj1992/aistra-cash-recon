import { useState, useEffect } from "react";
import { Database, Trash2, Link2, Brain, SlidersHorizontal, Plus } from "lucide-react";
import { PageHeader, Section, Card, Badge, EmptyState } from "../../components/ui";
import { useEngine } from "../../contexts/EngineContext";
import { CUSTOMERS, customerName } from "../../data/store";
import { fmtRupee } from "../../lib/format";

const TABS = [
  { key: "customers", label: "Customer master" },
  { key: "controls", label: "Tolerances & controls" },
  { key: "learned", label: "What the tool has learned" },
];

export default function MasterData() {
  const [tab, setTab] = useState("customers");
  return (
    <>
      <PageHeader title="Master data & rules" sub="Customers, tolerances, the auto-clear limit, and the rules the tool has learned. Learned items are visible and editable, never a black box." />
      <div className="tabs">
        {TABS.map((t) => <div key={t.key} className={`tab${tab === t.key ? " active" : ""}`} onClick={() => setTab(t.key)}>{t.label}</div>)}
      </div>
      {tab === "customers" && <Customers />}
      {tab === "controls" && <Controls />}
      {tab === "learned" && <Learned />}
    </>
  );
}

function Customers() {
  return (
    <Section title="Customers" sub="Names and known variants, GSTIN, bank accounts, terms, TDS, and group links.">
      <div className="table-wrap">
        <div className="table-scroll">
          <table className="table" style={{ minWidth: 900 }}>
            <thead><tr><th>Customer</th><th>Known as</th><th>GSTIN</th><th>Bank accounts</th><th>Terms</th><th className="num">TDS</th><th className="num">Disc</th><th>Group</th></tr></thead>
            <tbody>
              {CUSTOMERS.map((c) => (
                <tr key={c.id}>
                  <td className="strong">{c.name}</td>
                  <td className="muted" style={{ fontSize: "var(--fs-xs)" }}>{c.nameVariants.join(", ") || "—"}</td>
                  <td className="mono" style={{ fontSize: "var(--fs-xs)" }}>{c.gstin}</td>
                  <td className="mono" style={{ fontSize: "var(--fs-xs)" }}>{c.bankAccounts.length ? c.bankAccounts.map((a) => "…" + a.slice(-6)).join(", ") : <span className="muted">none yet</span>}</td>
                  <td>{c.terms}</td>
                  <td className="num">{c.tdsRate ? `${c.tdsRate}%` : "—"}</td>
                  <td className="num">{c.discountPct ? `${c.discountPct}%` : "—"}</td>
                  <td>{c.parent ? <Badge tone="info" sm>member of {customerName(c.parent)}</Badge> : c.groupMembers ? <Badge tone="info" sm>parent</Badge> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Section>
  );
}

function Controls() {
  const { spec, setAutoClearLimit } = useEngine();
  const ac = spec.resolution.autoClear;
  const [limit, setLimit] = useState(ac.valueLimit);
  useEffect(() => { setLimit(ac.valueLimit); }, [ac.valueLimit]);
  const sp = spec.resolution.shortPay;
  const km = spec.matchKeys;

  return (
    <>
      <div className="recon-split section">
        <Card title="Auto-clear control" subtitle="Below the limit, high-confidence matches clear with no review. Above it, a person approves.">
          <label className="field-label">Auto-clear value limit (INR)</label>
          <div style={{ display: "flex", gap: "var(--s-2)" }}>
            <input className="field" type="number" value={limit} onChange={(e) => setLimit(Number(e.target.value))} style={{ fontFamily: "var(--font-num)" }} />
            <button className="btn primary" onClick={() => setAutoClearLimit(limit)}>Save</button>
          </div>
          <div className="field-hint">Currently {fmtRupee(ac.valueLimit)}. Minimum confidence to auto-clear: {Math.round(ac.minConfidence * 100)}%.</div>
          <div className="alert info" style={{ marginTop: "var(--s-4)" }}><div><div className="at">Maker / checker</div><div className="ab">Posting financial entries needs maker and checker. The limit is the control: anything above it always goes to a person.</div></div></div>
        </Card>

        <Card title="Match tolerances" subtitle="The operators and parameters the spec matches on">
          {km.map((k, i) => (
            <div className="kv" key={i} style={i === km.length - 1 ? { borderBottom: "none" } : undefined}>
              <span className="k">{ruleLabel(k)}</span>
              <span className="v">{ruleParam(k)}</span>
            </div>
          ))}
          <div className="field-hint" style={{ marginTop: "var(--s-3)" }}>Change these in the Reconciliation builder, so every change versions the spec.</div>
        </Card>
      </div>

      <Section title="Short-pay handling" sub="How each cause posts.">
        <div className="grid g4">
          <RuleCard title="TDS" body="Gap matches the invoice TDS rate. Knock off in full, book TDS receivable." tone="warning" on={sp.tdsCheck} />
          <RuleCard title="Discount" body="Gap is the early-payment discount and paid before due. Book the discount." tone="info" on={sp.discountCheck} />
          <RuleCard title="Bank charge" body={`Small gap up to ${fmtRupee(sp.bankChargeMax)}. Book the charge.`} tone="neutral" on />
          <RuleCard title="Unexplained" body="Part-apply the cash, leave the rest open, raise a deduction with an owner." tone="danger" on />
        </div>
      </Section>
    </>
  );
}

function RuleCard({ title, body, tone, on }) {
  return (
    <div className="card card-pad">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <Badge tone={tone} sm>{title}</Badge>
        <span className={`toggle${on ? " on" : ""}`} style={{ pointerEvents: "none" }} />
      </div>
      <div className="muted" style={{ fontSize: "var(--fs-xs)", lineHeight: 1.5 }}>{body}</div>
    </div>
  );
}

function Learned() {
  const { learned, forgetRule, forgetLink, batch, run } = useEngine();
  const links = Object.entries(learned.accountLinks);
  const rules = learned.narrationRules;

  return (
    <>
      <div className="banner info section">
        <Brain size={16} />
        <div>The tool watches how a person clears each break and stops asking the same question next time. The straight-through rate climbs every month. {batch && <button className="link" onClick={run}>Re-run the batch</button>} to see the lift.</div>
      </div>

      <Section title="Learned account links" sub="A confirmed bank account to customer mapping. The next receipt from this account is known.">
        {links.length === 0 ? <EmptyState icon={Link2} title="No links learned yet" hint="Confirm a payer in the break workspace to teach the tool an account." /> : (
          <div className="table-wrap"><div className="table-scroll">
            <table className="table" style={{ minWidth: 0 }}>
              <thead><tr><th>Bank account</th><th>Customer</th><th></th></tr></thead>
              <tbody>
                {links.map(([tail, cid]) => (
                  <tr key={tail}>
                    <td className="mono">…{tail}</td>
                    <td className="strong">{customerName(cid)}</td>
                    <td style={{ textAlign: "right" }}><button className="rowact" onClick={() => forgetLink(tail)}><Trash2 size={12} /> Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        )}
      </Section>

      <Section title="Learned narration rules" sub="A narration pattern tagged once, so the next identical one clears itself.">
        {rules.length === 0 ? <EmptyState icon={Brain} title="No narration rules yet" hint="Tag a narration as a bank charge or known deduction to teach the tool." /> : (
          <div className="table-wrap"><div className="table-scroll">
            <table className="table" style={{ minWidth: 0 }}>
              <thead><tr><th>Pattern</th><th>Resolution</th><th></th></tr></thead>
              <tbody>
                {rules.map((r) => (
                  <tr key={r.id}><td className="mono" style={{ fontSize: "var(--fs-xs)" }}>{r.pattern}</td><td>{r.label}</td><td style={{ textAlign: "right" }}><button className="rowact" onClick={() => forgetRule(r.id)}><Trash2 size={12} /> Remove</button></td></tr>
                ))}
              </tbody>
            </table>
          </div></div>
        )}
      </Section>
    </>
  );
}

function ruleLabel(k) {
  return { "bank.amount": "Receipt amount vs invoice", "bank.txnDate": "Receipt date vs invoice", "bank.counterpartyHint": "Payer name vs customer" }[k.left] || k.left;
}
function ruleParam(k) {
  if (k.op === "numericTolerance") return `within ₹${k.params.abs}`;
  if (k.op === "dateWindow") return `within ${k.params.days} days`;
  if (k.op === "fuzzyText") return `≥ ${Math.round(k.params.min * 100)}% similar`;
  return k.op;
}
