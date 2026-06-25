// A small themed chart set, tokens only, colours adapt to light/dark and brand.
export const CHART_COLORS = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)", "var(--c6)"];
const AXIS = "var(--text-muted)";

// horizontal labelled bars, great for value-by-bucket and top-N lists
export function HBarList({ data, fmt, max }) {
  const m = max ?? Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="barlist">
      {data.map((d, i) => (
        <div className="barrow" key={d.label ?? i}>
          <div className="bl" title={d.label}>{d.label}</div>
          <div className="bartrack"><i style={{ width: `${(d.value / m) * 100}%`, background: d.color || CHART_COLORS[i % 6] }} /></div>
          <div className="bv">{fmt ? fmt(d.value) : d.value}</div>
        </div>
      ))}
    </div>
  );
}

// a clean donut with a centre value and its own legend
export function Donut({ data, centerValue, centerLabel, size = 180 }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = size / 2 - 14, cx = size / 2, cy = size / 2, C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--s-5)", flexWrap: "wrap" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" style={{ flex: "none" }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--surface-3)" strokeWidth="14" />
        {data.map((d, i) => {
          const frac = d.value / total;
          const dash = `${frac * C} ${C}`;
          const off = -acc * C;
          acc += frac;
          return <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={d.color || CHART_COLORS[i % 6]} strokeWidth="14"
            strokeDasharray={dash} strokeDashoffset={off} transform={`rotate(-90 ${cx} ${cy})`} strokeLinecap="butt" />;
        })}
        {centerValue != null && <text x={cx} y={cy - 2} textAnchor="middle" style={{ fontSize: "var(--fs-2xl)" }} fontWeight="600" fill="var(--text)" className="num">{centerValue}</text>}
        {centerLabel && <text x={cx} y={cy + 16} textAnchor="middle" style={{ fontSize: "var(--fs-2xs)" }} fill={AXIS}>{centerLabel}</text>}
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
        {data.map((d, i) => (
          <div key={d.label ?? i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "var(--fs-sm)" }}>
            <span style={{ width: 10, height: 10, borderRadius: "var(--r-xs)", background: d.color || CHART_COLORS[i % 6], flex: "none" }} />
            <span style={{ color: "var(--text-secondary)" }}>{d.label}</span>
            <span className="num" style={{ marginLeft: "auto", fontWeight: 600, paddingLeft: 12 }}>{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Sparkline({ data, color = CHART_COLORS[0], height = 32, width = 88 }) {
  if (!data?.length) return null;
  const max = Math.max(...data), min = Math.min(...data);
  const x = (i) => (i / (data.length - 1)) * width;
  const y = (v) => height - ((v - min) / (max - min || 1)) * (height - 4) - 2;
  const line = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}><path d={line} fill="none" stroke={color} strokeWidth="2" /></svg>;
}
