// Shared UI primitives on the Aistra component classes. Every screen uses these so
// the look stays identical. Tokens only, never a raw hex or px colour.
import { Inbox, ArrowUpRight, ArrowDownRight, Check, X } from "lucide-react";
import { confLabel, fmtMoney } from "../lib/format.js";

export function PageHeader({ title, sub, actions, badge }) {
  return (
    <div className="page-header">
      <div>
        <h1 style={{ display: "flex", alignItems: "center", gap: "var(--s-3)" }}>
          {title}
          {badge}
        </h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

export function Section({ title, children, actions, sub }) {
  return (
    <div className="section">
      {(title || actions) && (
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: "var(--s-3)", gap: "var(--s-3)" }}>
          <div>
            {title && <div className="section-title" style={{ marginBottom: sub ? 2 : 0 }}>{title}</div>}
            {sub && <div className="muted" style={{ fontSize: "var(--fs-xs)" }}>{sub}</div>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}

export function Badge({ children, tone = "neutral", sm }) {
  return <span className={`badge ${tone}${sm ? " sm" : ""}`}>{children}</span>;
}

// bucket -> badge tone, used everywhere a bucket is shown
const BUCKET_TONE = {
  autoMatched: "success", needsReview: "warning", shortPay: "warning",
  overpay: "info", unmatchedBank: "danger", unidentified: "danger", netted: "neutral",
};
export function BucketBadge({ bucket, label, sm }) {
  return <Badge tone={BUCKET_TONE[bucket] || "neutral"} sm={sm}>{label}</Badge>;
}

export function EmptyState({ title = "Nothing here", hint, action, icon }) {
  const I = icon || Inbox;
  return (
    <div className="empty">
      <div className="big"><I size={20} /></div>
      <div style={{ fontWeight: 600, color: "var(--text)" }}>{title}</div>
      {hint && <div style={{ marginTop: 4, fontSize: "var(--fs-sm)" }}>{hint}</div>}
      {action && <div style={{ marginTop: "var(--s-4)" }}>{action}</div>}
    </div>
  );
}

export function Skeleton({ height = 16, width = "100%", style }) {
  return <div className="skeleton" style={{ height, width, ...style }} />;
}

// KPI metric card. value is a preformatted string.
export function KpiCard({ label, value, delta, deltaDir, sub, hint, onClick, tone }) {
  const clickable = !!onClick;
  const dir = deltaDir || (typeof delta === "number" && delta < 0 ? "down" : "up");
  return (
    <div className={`metric${clickable ? " card clickable" : ""}`} onClick={onClick} style={clickable ? { cursor: "pointer" } : undefined}>
      <div className="label">{label}</div>
      <div className={`val${tone ? ` t-${tone}` : ""}`}>{value}</div>
      {delta != null && delta !== "" && (
        <div className={`delta ${dir}`}>
          {dir === "down" ? <ArrowDownRight size={13} /> : <ArrowUpRight size={13} />}
          {typeof delta === "number" ? `${delta > 0 ? "+" : ""}${delta.toFixed(1)}%` : delta}
        </div>
      )}
      {sub && <div className="muted" style={{ fontSize: "var(--fs-xs)", marginTop: 4 }}>{sub}</div>}
      {hint && <div className="muted" style={{ fontSize: "var(--fs-2xs)", marginTop: 4 }}>{hint}</div>}
    </div>
  );
}

export function Card({ title, subtitle, actions, children, footer, pad = true }) {
  return (
    <div className="card">
      {(title || actions) && (
        <div className="card-head">
          <div style={{ minWidth: 0 }}>
            {title && <div className="t">{title}</div>}
            {subtitle && <div className="muted" style={{ fontSize: "var(--fs-xs)", marginTop: 2 }}>{subtitle}</div>}
          </div>
          {actions && <div style={{ display: "flex", gap: 6, flex: "none", alignItems: "center" }}>{actions}</div>}
        </div>
      )}
      {pad ? <div className="card-pad">{children}</div> : children}
      {footer && <div className="card-foot">{footer}</div>}
    </div>
  );
}

// inline confidence meter + label
export function Confidence({ value, showLabel = true }) {
  const c = confLabel(value);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span className="confbar"><i style={{ width: `${Math.round(value * 100)}%`, background: c.color }} /></span>
      {showLabel && <span style={{ fontSize: "var(--fs-xs)", color: c.color, fontWeight: 600 }}>{Math.round(value * 100)}%</span>}
    </span>
  );
}

// a tabular money cell value (string) — caller puts it in a .num td
export const Money = ({ n, dp = 2 }) => <span className="num">{fmtMoney(n, dp)}</span>;

// a small pass/fail chip for a business rule
export function RuleChip({ pass, children }) {
  return (
    <span className={`status-dot ${pass ? "success" : "danger"}`} style={{ fontSize: "var(--fs-xs)", fontWeight: 500 }}>
      {children}
    </span>
  );
}

export function IconCheck({ ok }) {
  return ok
    ? <span className="ld" style={{ background: "var(--success-tint)", color: "var(--success)" }}><Check size={11} /></span>
    : <span className="ld" style={{ background: "var(--surface-2)", color: "var(--text-muted)" }}><X size={11} /></span>;
}
