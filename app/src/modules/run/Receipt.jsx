import { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Link2, Sparkles, Search, Plus, FileCheck, Copy, Send, Tag } from "lucide-react";
import { PageHeader, Card, Badge, BucketBadge, Confidence, IconCheck } from "../../components/ui";
import { useEngine } from "../../contexts/EngineContext";
import { BUCKETS } from "../../engine/score";
import { draftBreakNote } from "../../engine/extract";
import { INVOICES } from "../../data/store";
import { fmtMoney, fmtDate, fmtDateShort } from "../../lib/format";

export default function Receipt() {
  const { id } = useParams();
  const nav = useNavigate();
  const { batch, effective, clearReceipts, applyManual, learnLink, learnRule, learned } = useEngine();
  const [note, setNote] = useState("");
  const [noteSent, setNoteSent] = useState(false);
  const [forceOpen, setForceOpen] = useState(false);
  const [tagged, setTagged] = useState(false);

  const result = useMemo(() => batch?.results.find((r) => r.id === id), [batch, id]);
  if (!result) return <div><PageHeader title="Loading receipt…" sub="If this persists, run a batch first." /><button className="btn" onClick={() => nav("/run/worklist")}><ArrowLeft size={15} /> Back to worklist</button></div>;

  const r = effective(result);
  const meta = BUCKETS[r.bucket];
  const invoices = r.match?.invoices || [];
  const invTotal = invoices.reduce((s, i) => s + i.openAmount, 0);
  const gap = invTotal - r.receipt.amount; // +ve short, -ve over
  const cleared = r.decision?.cleared || r.bucket === "autoMatched";
  const nameOnly = r.identity?.customer && r.identity.confidence < 0.95;
  const accTail = (r.receipt.counterpartyAccount || "").slice(-6);
  const alreadyLinked = !!learned.accountLinks[accTail];

  return (
    <>
      <div className="crumbs"><span onClick={() => nav("/run/worklist")} className="link quiet" style={{ cursor: "pointer" }}>Worklist</span><span className="sep">/</span><span>{r.id}</span></div>
      <PageHeader
        title={r.identity?.customer?.name || r.receipt.counterpartyHint}
        sub={`${r.receipt.bankRef} · ${fmtDate(r.receipt.txnDate)} · ${fmtMoney(r.receipt.amount)}`}
        badge={<BucketBadge bucket={r.bucket} label={meta.label} />}
        actions={
          <>
            <button className="btn ghost" onClick={() => nav("/run/worklist")}><ArrowLeft size={15} /> Back</button>
            {!cleared && r.bucket !== "unidentified" && r.bucket !== "unmatchedBank" && (
              <button className="btn primary" onClick={() => clearReceipts([r.id], `Approved ${meta.label.toLowerCase()}`)}><Check size={15} /> Approve & clear</button>
            )}
          </>
        }
      />

      {cleared && <div className="banner success section"><Check size={16} /> Cleared. {r.decision?.note || r.reason}</div>}

      {/* the heart: both sides together with the gap already worked out */}
      <div className="recon-split section">
        {/* LEFT — the receipt + who paid */}
        <Card title="The receipt" subtitle="Extracted bank fields">
          <KV k="Amount" v={<span className="num strong">{fmtMoney(r.receipt.amount)}</span>} />
          <KV k="Txn date" v={fmtDate(r.receipt.txnDate)} />
          <KV k="Remitter" v={r.receipt.counterpartyHint} />
          <KV k="Remitter A/c" v={<span className="mono">…{accTail}</span>} />
          <KV k="Narration" v={<span style={{ fontSize: "var(--fs-xs)" }}>{r.receipt.narration}</span>} />
          <KV k="UTR" v={<span className="mono">{r.receipt.bankRef}</span>} last />

          <div style={{ marginTop: "var(--s-4)", padding: "var(--s-3)", background: "var(--surface-2)", borderRadius: "var(--r-md)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: "var(--fs-xs)", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: ".05em" }}>Who paid</div>
              <Badge tone={r.identity?.customer ? (nameOnly ? "warning" : "success") : "danger"} sm>{r.identity?.method}</Badge>
            </div>
            <div style={{ fontWeight: 600, marginTop: 6 }}>{r.identity?.customer?.name || "Not identified"}</div>
            <div className="muted" style={{ fontSize: "var(--fs-xs)", marginTop: 2 }}>{r.identity?.evidence}</div>
            {nameOnly && !alreadyLinked && (
              <button className="btn sm" style={{ marginTop: "var(--s-3)" }} onClick={() => learnLink(r.receipt.counterpartyAccount, r.identity.customer.id, r.identity.customer.name)}>
                <Link2 size={13} /> Link A/c …{accTail} to {r.identity.customer.name}
              </button>
            )}
            {alreadyLinked && <div className="status-dot success" style={{ marginTop: "var(--s-3)", fontSize: "var(--fs-xs)" }}>Account now linked. Re-run to see it clear on its own.</div>}
          </div>
        </Card>

        {/* RIGHT — candidate invoices + the gap */}
        <Card title="The match" subtitle={r.match?.layer ? `Found by: ${r.match.layer}` : "No invoice found"}>
          {invoices.length === 0 ? (
            <div className="muted" style={{ fontSize: "var(--fs-sm)" }}>{r.reason}</div>
          ) : (
            <>
              <table className="table" style={{ minWidth: 0 }}>
                <thead><tr><th>Invoice</th><th>Date</th><th className="num">Open</th></tr></thead>
                <tbody>
                  {invoices.map((i) => (
                    <tr key={i.id}><td className="strong mono" style={{ fontSize: "var(--fs-xs)" }}>{i.invoiceNumber}</td><td>{fmtDateShort(i.invoiceDate)}</td><td className="num">{fmtMoney(i.openAmount)}</td></tr>
                  ))}
                  <tr className="fin-row total"><td>Total invoices</td><td></td><td className="num">{fmtMoney(invTotal)}</td></tr>
                  <tr><td className="muted">Receipt</td><td></td><td className="num">{fmtMoney(r.receipt.amount)}</td></tr>
                </tbody>
              </table>

              {/* the gap, pre-worked */}
              <div style={{ marginTop: "var(--s-3)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--fs-xs)", marginBottom: "var(--s-2)" }}>
                  <span className="muted">{gap > 0.5 ? "Short by" : gap < -0.5 ? "Over by" : "Balanced"}</span>
                  <span className="num" style={{ fontWeight: 600, color: Math.abs(gap) < 0.5 ? "var(--success)" : "var(--warning)" }}>{Math.abs(gap) < 0.5 ? "₹0.00" : fmtMoney(Math.abs(gap))}</span>
                </div>
                <div className="gapbar">
                  <i className="fill" style={{ width: `${Math.min(100, (r.receipt.amount / invTotal) * 100)}%` }} />
                  {gap > 0.5 && <i className="gap" style={{ width: `${(gap / invTotal) * 100}%` }} />}
                </div>
              </div>

              {r.match?.candidates?.length > 1 && (
                <div style={{ marginTop: "var(--s-4)" }}>
                  <div className="muted" style={{ fontSize: "var(--fs-2xs)", textTransform: "uppercase", letterSpacing: ".05em", fontWeight: 600, marginBottom: 6 }}>Other candidate groups</div>
                  {r.match.candidates.slice(1, 3).map((g, i) => (
                    <div key={i} className="rule-row" style={{ marginBottom: 6 }}>
                      <span className="rule-token">{Math.round(g.score * 100)}%</span>
                      <span style={{ fontSize: "var(--fs-xs)" }}>{g.invoices.map((x) => x.invoiceNumber).join(" + ")} = {fmtMoney(g.total)} (off {fmtMoney(g.diff)})</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* short-pay cause + bookings */}
      {r.shortPay && (
        <div className="section">
          <Card title={`Suspected cause: ${r.shortPay.reason}`} subtitle={r.shortPay.detail}>
            <div className="alert info" style={{ marginBottom: "var(--s-4)" }}><div><div className="at">How it posts</div><div className="ab">{r.shortPay.posting}</div></div></div>
            <table className="table" style={{ minWidth: 0 }}>
              <thead><tr><th>Account</th><th>Dr/Cr</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {r.shortPay.bookings.map((b, i) => (
                  <tr key={i}><td>{b.account}</td><td><Badge tone={b.dc === "Dr" ? "info" : "neutral"} sm>{b.dc}</Badge></td><td className="num">{fmtMoney(b.amount)}</td></tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      <div className="recon-split section">
        {/* business rules */}
        <Card title="Business rules" subtitle="Each match key in the spec, run as a check">
          {(r.rules || []).length === 0 ? <div className="muted" style={{ fontSize: "var(--fs-sm)" }}>No invoice matched, so no rules to run.</div> : (
            (r.rules || []).map((rule, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: "var(--s-3)", padding: "var(--s-2) 0", borderBottom: i < r.rules.length - 1 ? "var(--border)" : "none" }}>
                <IconCheck ok={rule.pass} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "var(--fs-sm)", fontWeight: 500 }}>{rule.name}</div>
                  <div className="muted" style={{ fontSize: "var(--fs-xs)" }}>{rule.detail}</div>
                </div>
                <Badge tone={rule.pass ? "success" : "danger"} sm>{rule.pass ? "Pass" : "Fail"}</Badge>
              </div>
            ))
          )}
          <div style={{ marginTop: "var(--s-4)", paddingTop: "var(--s-3)", borderTop: "var(--border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--s-2)" }}>
              <span style={{ fontSize: "var(--fs-sm)", fontWeight: 600 }}>Overall confidence</span>
              <Confidence value={r.confidence} />
            </div>
            <div className="muted" style={{ fontSize: "var(--fs-xs)", lineHeight: 1.5 }}>
              = payer certainty {Math.round((r.identity?.confidence || 0) * 100)}% ({r.identity?.method?.toLowerCase()}) × match strength {Math.round((r.match?.score || 0) * 100)}% ({r.match?.layer?.toLowerCase()}).
            </div>
          </div>
        </Card>

        {/* pipeline trace — how the deterministic engine got here */}
        <Card title="How the engine matched this" subtitle="Layers run cheapest and surest first, stopping at the first confident hit">
          {(r.match?.trace || []).map((t, i) => (
            <div className="layer-step" key={i}>
              <span className="ld" style={{ background: t.fired ? "var(--success-tint)" : "var(--surface-2)", color: t.fired ? "var(--success)" : "var(--text-muted)" }}>
                {t.fired ? <Check size={11} /> : i + 1}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: t.fired ? 600 : 500, fontSize: "var(--fs-sm)", color: t.fired ? "var(--text)" : "var(--text-muted)" }}>{t.layer}</div>
                <div className="muted" style={{ fontSize: "var(--fs-xs)" }}>{t.note}</div>
              </div>
            </div>
          ))}
          {!r.match?.trace && <div className="muted" style={{ fontSize: "var(--fs-sm)" }}>Payer not identified, so the match pipeline did not run.</div>}
        </Card>
      </div>

      {/* actions: force match + AI draft + learn */}
      <div className="section">
        <Card title="Actions">
          <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", marginBottom: "var(--s-4)" }}>
            <button className="btn" onClick={() => setForceOpen((o) => !o)}><Search size={14} /> Force match / split</button>
            <button className="btn" onClick={() => { setNote(draftBreakNote(r, r.shortPay)); setNoteSent(false); }}><Sparkles size={14} /> Draft note / query</button>
            {r.shortPay?.reason === "Unexplained" && !tagged && (
              <button className="btn" onClick={() => { learnRule(narrationPattern(r.receipt.narration), "bankCharge", "Known deduction (learned)"); setTagged(true); }}>
                <Tag size={14} /> Always treat this narration as known
              </button>
            )}
            <button className="btn ghost" onClick={() => nav("/run/posting")}><FileCheck size={14} /> See posting preview</button>
          </div>

          {tagged && <div className="status-dot success" style={{ fontSize: "var(--fs-xs)", marginBottom: "var(--s-4)" }}>Narration pattern learned. Re-run the batch and the next identical one clears itself.</div>}

          {note && (
            <div className="suggestion" style={{ marginBottom: "var(--s-4)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, marginBottom: "var(--s-2)" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "var(--fs-xs)", fontWeight: 600, color: "var(--info)" }}><Sparkles size={13} /> AI-drafted, edit before sending</span>
                {noteSent && <Badge tone="success" sm>Sent · clock started</Badge>}
              </div>
              <textarea className="field" rows={3} value={note} onChange={(e) => setNote(e.target.value)} style={{ marginBottom: "var(--s-2)" }} />
              <div style={{ display: "flex", gap: "var(--s-2)", justifyContent: "flex-end" }}>
                <button className="btn sm ghost" onClick={() => navigator.clipboard?.writeText(note)}><Copy size={13} /> Copy</button>
                <button className="btn sm" onClick={() => setNoteSent(true)}><Send size={13} /> Mark as sent</button>
              </div>
            </div>
          )}

          {forceOpen && <ForceMatch result={r} onApply={(invs, residual, treatment, note) => { applyManual(r.id, invs, residual, `${note} · residual ${treatment}`); setForceOpen(false); }} />}
        </Card>
      </div>
    </>
  );
}

function KV({ k, v, last }) {
  return <div className="kv" style={last ? { borderBottom: "none" } : undefined}><span className="k">{k}</span><span className="v">{v}</span></div>;
}

// a short, stable pattern lifted from a narration, used to seed a learned rule
function narrationPattern(narration) {
  const stop = new Set(["NEFT", "RTGS", "IMPS", "CR", "DR", "PAYMENT", "PART", "THE", "LTD", "AND"]);
  const words = (narration || "").toUpperCase().replace(/[^A-Z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !stop.has(w));
  return words.slice(0, 2).join(" ") || narration;
}

// manual application: search open invoices, pick one or many, split the amount,
// and choose how to treat any residual (PRD §12.7).
function ForceMatch({ result, onApply }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState((result.match?.invoices || []).map((i) => i.id));
  const [treatment, setTreatment] = useState("leaveOpen");
  const cust = result.identity?.customer;
  const options = INVOICES.filter((i) => i.openAmount > 0 && (i.invoiceNumber.toLowerCase().includes(q.toLowerCase()) || (cust && i.customerId === cust.id)));
  const pickedInvs = INVOICES.filter((i) => picked.includes(i.id));
  const total = pickedInvs.reduce((s, i) => s + i.openAmount, 0);
  const residual = +(total - result.receipt.amount).toFixed(2);
  const TREATMENTS = [
    { key: "leaveOpen", label: "Leave open" },
    { key: "writeOff", label: "Write off" },
    { key: "onAccount", label: "On account" },
  ];

  return (
    <div style={{ border: "var(--border)", borderRadius: "var(--r-md)", padding: "var(--s-4)" }}>
      <div className="search" style={{ maxWidth: "none", marginBottom: "var(--s-3)" }}>
        <Search size={14} className="ico" />
        <input placeholder="Search open invoices by number" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="table-scroll" style={{ maxHeight: 220, overflowY: "auto" }}>
        <table className="table" style={{ minWidth: 0 }}>
          <tbody>
            {options.map((i) => {
              const on = picked.includes(i.id);
              return (
                <tr key={i.id} className={on ? "on" : ""} style={{ cursor: "pointer" }} onClick={() => setPicked((p) => on ? p.filter((x) => x !== i.id) : [...p, i.id])}>
                  <td className="sel"><span className={`check${on ? " on" : ""}`}>{on && <Check size={12} />}</span></td>
                  <td className="mono strong" style={{ fontSize: "var(--fs-xs)" }}>{i.invoiceNumber}</td>
                  <td className="muted" style={{ fontSize: "var(--fs-xs)" }}>{fmtDateShort(i.invoiceDate)}</td>
                  <td className="num">{fmtMoney(i.openAmount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: "var(--fs-sm)", marginTop: "var(--s-3)" }}>
        Picked <b>{pickedInvs.length}</b> · total <span className="num">{fmtMoney(total)}</span> · receipt <span className="num">{fmtMoney(result.receipt.amount)}</span>
        {Math.abs(residual) > 0.5 && <span style={{ color: "var(--warning)" }}> · residual {fmtMoney(Math.abs(residual))} {residual > 0 ? "short" : "overpaid"}</span>}
      </div>
      {Math.abs(residual) > 0.5 && (
        <div style={{ display: "flex", alignItems: "center", gap: "var(--s-2)", marginTop: "var(--s-3)" }}>
          <span className="muted" style={{ fontSize: "var(--fs-xs)", fontWeight: 600 }}>Residual treatment</span>
          <div className="seg-control">
            {TREATMENTS.map((t) => <button key={t.key} className={treatment === t.key ? "on" : ""} onClick={() => setTreatment(t.key)}>{t.label}</button>)}
          </div>
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "var(--s-4)" }}>
        <button className="btn primary sm" disabled={!pickedInvs.length} onClick={() => onApply(pickedInvs, Math.max(0, residual), Math.abs(residual) > 0.5 ? TREATMENTS.find((t) => t.key === treatment).label.toLowerCase() : "none", `Manually applied to ${pickedInvs.map((i) => i.invoiceNumber).join(", ")}`)}>
          <Plus size={13} /> Apply
        </button>
      </div>
    </div>
  );
}
