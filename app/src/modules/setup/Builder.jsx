import { useState } from "react";
import { Wand2, Check, AlertTriangle, RotateCcw, History, FlaskConical } from "lucide-react";
import { PageHeader, Section, Card, Badge } from "../../components/ui";
import { useEngine } from "../../contexts/EngineContext";
import { compile } from "../../engine/compiler";
import { UNSUPPORTED_EXAMPLE } from "../../data/store";

const BUCKETS = [
  { key: "documents", label: "1 · Documents to expect", hint: "How many sources, and what each one is." },
  { key: "fields", label: "2 · Fields in each document", hint: "The columns and what they mean." },
  { key: "rules", label: "3 · Rules to apply", hint: "How to match, on which fields, with what tolerance." },
  { key: "cases", label: "4 · How to handle specific cases", hint: "Short pay, overpay, no match, many to one." },
  { key: "output", label: "5 · What to do with the output", hint: "What to post, export, or flag." },
];

export default function Builder() {
  const { instructions, spec, specHistory, approveSpec } = useEngine();
  const [draft, setDraft] = useState(instructions);
  const [compiled, setCompiled] = useState(null);
  const [dirty, setDirty] = useState(false);

  const recompile = () => { setCompiled(compile(draft)); setDirty(false); };
  const edit = (key, val) => { setDraft((d) => ({ ...d, [key]: val })); setDirty(true); };
  const tryUnsupported = () => { const d = { ...draft, rules: draft.rules + "\n" + UNSUPPORTED_EXAMPLE }; setDraft(d); setCompiled(compile(d)); setDirty(false); };
  const approve = () => { approveSpec(compiled.spec, draft); setCompiled(null); };

  return (
    <>
      <PageHeader
        title="Reconciliation builder"
        sub="Write plain instructions in five buckets. The model compiles them once into a reviewed, versioned spec. From then on a deterministic engine runs that spec the same way every time."
        badge={<Badge tone="neutral" sm>Active: spec v{spec.version}</Badge>}
        actions={<button className="btn" onClick={tryUnsupported} title="Add an out-of-library ask to see the compiler refuse"><FlaskConical size={14} /> Try an unsupported rule</button>}
      />

      <div className="banner info section">
        <Wand2 size={16} />
        <div>Natural language is how you <b>author</b> a rule, not how a rule <b>runs</b>. Compile once, review, then run deterministically. The model never decides a match.</div>
      </div>

      <div className="recon-split section">
        {/* LEFT — the five buckets */}
        <div>
          <Card title="Your instructions" subtitle="Edit any bucket, then compile">
            {BUCKETS.map((b) => (
              <div key={b.key} className="form-section" style={{ paddingTop: "var(--s-4)" }}>
                <div className="fst">{b.label}</div>
                <div className="fsd">{b.hint}</div>
                <textarea className="field" rows={b.key === "documents" ? 3 : 4} value={draft[b.key]} onChange={(e) => edit(b.key, e.target.value)} />
              </div>
            ))}
            <div className="form-actions">
              <button className="btn ghost" onClick={() => { setDraft(instructions); setCompiled(null); setDirty(false); }}><RotateCcw size={14} /> Revert</button>
              <button className="btn primary" onClick={recompile}><Wand2 size={14} /> Compile</button>
            </div>
          </Card>
        </div>

        {/* RIGHT — the compiled spec, in readable lines */}
        <div>
          {!compiled ? (
            <Card title="Compiled spec" subtitle="Compile to see the rule in plain lines">
              <div className="empty" style={{ padding: "var(--s-12) var(--s-6)" }}>
                <div className="big"><Wand2 size={20} /></div>
                <div style={{ fontWeight: 600, color: "var(--text)" }}>Nothing compiled yet</div>
                <div style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>Press Compile to turn your instructions into a reviewed spec.</div>
              </div>
            </Card>
          ) : (
            <Card
              title="Compiled spec"
              subtitle={dirty ? "Instructions changed since this compile" : `Draft v${compiled.spec.version} · ready to review`}
              actions={<Badge tone={compiled.valid ? "success" : "danger"} sm>{compiled.valid ? "Valid" : "Needs attention"}</Badge>}
            >
              {/* honest refusals first */}
              {compiled.refusals.length > 0 && compiled.refusals.map((r, i) => (
                <div className="alert danger" key={i} style={{ marginBottom: "var(--s-3)" }}>
                  <AlertTriangle size={16} style={{ color: "var(--danger)", flex: "none" }} />
                  <div><div className="at">Cannot compile this ask</div><div className="ab">{r}.</div></div>
                </div>
              ))}

              {compiled.notes.length > 0 && (
                <div className="alert info" style={{ marginBottom: "var(--s-4)" }}>
                  <div><div className="at">What the compiler set</div><div className="ab">{compiled.notes.map((n, i) => <div key={i}>· {n}</div>)}</div></div>
                </div>
              )}

              {/* the spec, grouped, in plain lines */}
              {groupLines(compiled.lines).map((g) => (
                <div key={g.group} style={{ marginBottom: "var(--s-4)" }}>
                  <div className="section-title" style={{ marginBottom: 6 }}>{g.group}</div>
                  {g.items.map((line, i) => (
                    <div key={i} style={{ display: "flex", gap: "var(--s-2)", padding: "6px 0", fontSize: "var(--fs-sm)", lineHeight: 1.5 }}>
                      <Check size={14} style={{ color: "var(--brand)", flex: "none", marginTop: 3 }} />
                      <span style={{ color: "var(--text-secondary)" }}>{line.text}</span>
                    </div>
                  ))}
                </div>
              ))}

              <div className="form-actions">
                <button className="btn ghost" onClick={() => setCompiled(null)}>Reject</button>
                <button className="btn primary" disabled={!compiled.valid} onClick={approve}><Check size={14} /> Approve spec v{compiled.spec.version}</button>
              </div>
              {!compiled.valid && <div className="field-hint" style={{ textAlign: "right" }}>Resolve the refusal above, then recompile to approve.</div>}
            </Card>
          )}
        </div>
      </div>

      <Section title="Spec version history" sub="Every approved spec is versioned. Each batch records which version ran.">
        <Card pad={false}>
          <div style={{ padding: "var(--s-5)" }}>
            {specHistory.map((s, i) => (
              <div className="tline" key={s.version ?? i}>
                <span className="tdot" style={{ background: i === 0 ? "var(--brand)" : "var(--n-300)" }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: "var(--fs-sm)" }}>Spec v{s.version} {i === 0 && <Badge tone="success" sm>active</Badge>}</span>
                    <span className="muted" style={{ fontSize: "var(--fs-xs)" }}>{s.createdBy || "Rishabh Jhunjhunwala"}</span>
                  </div>
                  <div className="muted" style={{ fontSize: "var(--fs-xs)", marginTop: 2 }}>{s.changeNote}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </Section>
    </>
  );
}

function groupLines(lines) {
  const order = ["Documents", "Match rules", "Resolution", "Output"];
  const map = {};
  for (const l of lines) (map[l.group] = map[l.group] || []).push(l);
  return order.filter((g) => map[g]).map((g) => ({ group: g, items: map[g] }));
}
