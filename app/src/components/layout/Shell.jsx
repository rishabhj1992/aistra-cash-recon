import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import * as Icons from "lucide-react";
import { Menu, Sun, Moon, Play, RotateCcw } from "lucide-react";
import { RUN, SETUP } from "./nav";
import { useEngine } from "../../contexts/EngineContext";

function Ico({ name, size = 16 }) {
  const C = Icons[name] || Icons.Square;
  return <C size={size} className="ico" />;
}

export function Shell({ children }) {
  const { theme, toggleTheme, run, batch, spec, reset } = useEngine();
  const [collapsed, setCollapsed] = useState(false);
  const [mobnav, setMobnav] = useState(false);
  const loc = useLocation();

  const item = (to, icon, label) => (
    <NavLink key={to} to={to} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} onClick={() => setMobnav(false)} title={label}>
      <Ico name={icon} /><span className="lbl">{label}</span>
    </NavLink>
  );

  const stp = batch ? `${Math.round(batch.summary.stpRate * 100)}% STP` : "No batch yet";

  return (
    <div className="app" data-collapsed={collapsed ? "" : undefined} data-mobnav={mobnav ? "open" : undefined}>
      <div className={`scrim${mobnav ? " on" : ""}`} onClick={() => setMobnav(false)} style={{ zIndex: "var(--z-scrim)" }} />
      <aside className="sidebar">
        <div className="brandmark">
          <div className="dot">A</div>
          <div className="name">Aistra Recon</div>
        </div>
        <nav className="nav">
          <div className="nav-group">Run</div>
          {RUN.map((d) => item(d.route, d.icon, d.label))}
          <div className="nav-group">Setup</div>
          {SETUP.map((d) => item(d.route, d.icon, d.label))}
        </nav>
        <div className="nav-foot">Cash application · spec v{spec.version} · powered by Aistra</div>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <button className="hamburger mob-only" onClick={() => setMobnav((m) => !m)} aria-label="Menu"><Menu size={16} /></button>
          <button className="hamburger desk-only" onClick={() => setCollapsed((c) => !c)} aria-label="Collapse sidebar"><Menu size={16} /></button>
          <div className="muted crumb-label" style={{ fontSize: "var(--fs-sm)", fontWeight: 500 }}>
            Bank cash application <span style={{ opacity: 0.5 }}>/</span> <span style={{ color: "var(--text)" }}>{stp}</span>
          </div>
          <div className="spacer" />
          <button className="btn sm" onClick={run} title="Run the batch with the approved spec">
            <Play size={14} /> Run batch
          </button>
          <button className="icon-btn desk-only" onClick={reset} aria-label="Reset demo" title="Reset demo">
            <RotateCcw size={15} />
          </button>
          <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </header>

        <main className="main">
          <div className="page view active" key={loc.pathname}>{children}</div>
        </main>
      </div>

      <Toast />
    </div>
  );
}

function Toast() {
  const { toast } = useEngine();
  if (!toast) return null;
  return (
    <div id="toaster">
      <div className="toast"><Icons.Check size={15} /> {toast.msg}</div>
    </div>
  );
}
