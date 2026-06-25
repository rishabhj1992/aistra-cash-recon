// The single source of run-time state. Holds the active spec and its version
// history, the learned rules, the audit log, and the current batch result. Runs
// the deterministic engine on demand and records every action that posts or
// learns. Persists to localStorage so a demo survives a refresh.
import { createContext, useContext, useState, useCallback, useEffect, useMemo } from "react";
import { runBatch } from "../engine/runner.js";
import { cashApplicationSpec } from "../engine/spec.js";
import { buildPosting } from "../engine/posting.js";
import { emptyLearned, learnAccountLink, learnNarrationRule, removeNarrationRule, removeAccountLink } from "../engine/learning.js";
import { buildSources } from "../data/store.js";
import { DEFAULT_INSTRUCTIONS } from "../data/instructions.js";

const Ctx = createContext(null);
const LS_KEY = "aistra_recon_v1";

// Maker / checker (PRD §14): the person who clears and applies (maker) cannot be the
// person who confirms the posting (checker). Both names land in the audit record.
export const MAKER = "Rishabh Jhunjhunwala";
export const CHECKER = "Priya Nair";

function load() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; }
}

export function EngineProvider({ children }) {
  const persisted = load();
  const [theme, setTheme] = useState(persisted.theme || "light");
  const [spec, setSpec] = useState(persisted.spec || cashApplicationSpec());
  const [specHistory, setSpecHistory] = useState(persisted.specHistory || [cashApplicationSpec()]);
  const [instructions, setInstructions] = useState(persisted.instructions || DEFAULT_INSTRUCTIONS);
  const [learned, setLearned] = useState(persisted.learned || emptyLearned());
  const [audit, setAudit] = useState(persisted.audit || []);
  const [batch, setBatch] = useState(null);          // current run result
  const [decisions, setDecisions] = useState({});    // per-receipt manual overrides + cleared flags
  const [toast, setToast] = useState(null);

  // theme on <html>
  useEffect(() => { document.documentElement.setAttribute("data-theme", theme); }, [theme]);

  // auto-run a batch on first mount so any screen opens populated (silent, no audit)
  useEffect(() => {
    setBatch(runBatch(spec, buildSources(), learned));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // persist the durable bits
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify({ theme, spec, specHistory, instructions, learned, audit }));
  }, [theme, spec, specHistory, instructions, learned, audit]);

  const notify = useCallback((msg) => { setToast({ msg, at: Date.now() }); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);

  const logAudit = useCallback((event) => {
    setAudit((a) => [{ id: `A${a.length + 1}`, at: new Date().toISOString(), specVersion: spec.version, actor: MAKER, role: "Maker", ...event }, ...a]);
  }, [spec.version]);

  // run the engine with the current spec + learned rules
  const run = useCallback(() => {
    const res = runBatch(spec, buildSources(), learned);
    setBatch(res);
    setDecisions({});
    logAudit({ category: "Run", action: "Batch processed", detail: `${res.summary.totalCount} receipts, STP ${(res.summary.stpRate * 100).toFixed(0)}%`, after: `Spec v${spec.version}` });
    return res;
  }, [spec, learned, logAudit]);

  // approve / clear a receipt (single or bulk)
  const clearReceipts = useCallback((ids, note = "Approved match") => {
    setDecisions((d) => {
      const next = { ...d };
      ids.forEach((id) => { next[id] = { ...(next[id] || {}), cleared: true, note }; });
      return next;
    });
    logAudit({ category: "Clear", action: ids.length > 1 ? `Cleared ${ids.length} receipts` : "Cleared receipt", detail: note });
    notify(ids.length > 1 ? `${ids.length} receipts cleared` : "Receipt cleared");
  }, [logAudit, notify]);

  // record a manual application / force match
  const applyManual = useCallback((id, invoices, residual, note) => {
    setDecisions((d) => ({ ...d, [id]: { ...(d[id] || {}), cleared: true, manual: { invoices, residual }, note } }));
    logAudit({ category: "Manual", action: "Manual application", detail: note || `Applied to ${invoices.map((i) => i.invoiceNumber).join(", ")}` });
    notify("Applied");
  }, [logAudit, notify]);

  // learning: confirm an account -> customer link, then re-run so the lift shows
  const learnLink = useCallback((account, customerId, customerName) => {
    const next = learnAccountLink(learned, account, customerId, customerName);
    setLearned(next);
    logAudit({ category: "Learn", action: "Learned account link", detail: `A/c …${account.slice(-6)} -> ${customerName}` });
    notify(`Learned: ${customerName} will be known next time`);
    return next;
  }, [learned, logAudit, notify]);

  const learnRule = useCallback((pattern, resolution, label) => {
    const next = learnNarrationRule(learned, pattern, resolution, label);
    setLearned(next);
    logAudit({ category: "Learn", action: "Learned narration rule", detail: `"${pattern}" -> ${label}` });
    notify("Rule learned");
  }, [learned, logAudit, notify]);

  const forgetRule = useCallback((id) => setLearned((l) => removeNarrationRule(l, id)), []);
  const forgetLink = useCallback((tail) => setLearned((l) => removeAccountLink(l, tail)), []);

  // approve a compiled spec from the Builder: version it, set active, log it
  const approveSpec = useCallback((newSpec, savedInstructions) => {
    const versioned = { ...newSpec, status: "approved", version: spec.version + 1, createdAt: new Date().toISOString() };
    setSpec(versioned);
    setSpecHistory((h) => [versioned, ...h]);
    if (savedInstructions) setInstructions(savedInstructions);
    logAudit({ category: "Spec", action: "Spec approved", detail: versioned.changeNote || "Compiled from instructions", after: `v${versioned.version}` });
    notify(`Spec v${versioned.version} approved`);
  }, [spec.version, logAudit, notify]);

  const setAutoClearLimit = useCallback((limit) => {
    setSpec((s) => ({ ...s, resolution: { ...s.resolution, autoClear: { ...s.resolution.autoClear, valueLimit: limit } } }));
    logAudit({ category: "Control", action: "Auto-clear limit changed", detail: `₹${limit.toLocaleString("en-IN")}` });
  }, [logAudit]);

  // derived: a receipt's effective status after manual decisions
  const effective = useCallback((r) => {
    const d = decisions[r.id];
    if (d?.cleared) return { ...r, bucket: r.bucket === "autoMatched" ? "autoMatched" : r.bucket, cleared: true, status: "Cleared", _decided: true, decision: d };
    return r;
  }, [decisions]);

  const reset = useCallback(() => {
    localStorage.removeItem(LS_KEY);
    setSpec(cashApplicationSpec()); setSpecHistory([cashApplicationSpec()]);
    setInstructions(DEFAULT_INSTRUCTIONS); setLearned(emptyLearned()); setAudit([]);
    setBatch(null); setDecisions({}); notify("Demo reset");
  }, [notify]);

  const value = useMemo(() => ({
    theme, toggleTheme: () => setTheme((t) => (t === "light" ? "dark" : "light")),
    spec, specHistory, instructions, setInstructions, learned, audit, logAudit,
    batch, run, decisions, effective,
    clearReceipts, applyManual, learnLink, learnRule, forgetRule, forgetLink,
    approveSpec, setAutoClearLimit, buildPostingFor: (r, c) => buildPosting(r, c, spec),
    toast, notify, reset,
  }), [theme, spec, specHistory, instructions, learned, audit, batch, decisions, run, effective, clearReceipts, applyManual, learnLink, learnRule, forgetRule, forgetLink, approveSpec, setAutoClearLimit, logAudit, toast, notify, reset]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useEngine() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useEngine must be used inside EngineProvider");
  return v;
}
