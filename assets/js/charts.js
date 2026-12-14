// Chart helpers and chart components. Every chart is plain SVG or HTML built from data,
// coloured by --un-series-1..4 (Atlassian chart tokens, validated for colour-blind separation).
// Rules: one value axis, 2px lines, rounded data-ends, 2px gaps between stacked fills,
// a legend for two or more series, a native hover title per column and a data table.
(function () {
  const I = window.ic;
  const r1 = (n) => Math.round(n * 10) / 10;
  const nice = (m) => { const p = Math.pow(10, Math.floor(Math.log10(m || 1))); for (const k of [1, 2, 2.5, 5, 10]) if (k * p >= m) return k * p; return 10 * p; };
  const k = (v) => (v >= 1e6 ? r1(v / 1e6) + "M" : v >= 1e3 ? r1(v / 1e3) + "k" : String(r1(v)));
  const money = (v) => "$" + k(v);
  const pct = (v) => r1(v) + "%";
  const svgOpen = (w, h, label) => `<svg class="un-viz" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">`;
  const topRounded = (x, y0, y1, bw, r = 4) => { const h = y0 - y1; r = Math.min(r, h, bw / 2); return `M${r1(x)} ${r1(y0)}V${r1(y1 + r)}Q${r1(x)} ${r1(y1)} ${r1(x + r)} ${r1(y1)}H${r1(x + bw - r)}Q${r1(x + bw)} ${r1(y1)} ${r1(x + bw)} ${r1(y1 + r)}V${r1(y0)}Z`; };
  const rightRounded = (x0, x1, y, bh, r = 4) => { const w = x1 - x0; r = Math.min(r, w, bh / 2); return `M${r1(x0)} ${r1(y)}H${r1(x1 - r)}Q${r1(x1)} ${r1(y)} ${r1(x1)} ${r1(y + r)}V${r1(y + bh - r)}Q${r1(x1)} ${r1(y + bh)} ${r1(x1 - r)} ${r1(y + bh)}H${r1(x0)}Z`; };

  function axes({ w, h, L, R, T, B, M, fmt, labels, x, ticks = 4, every }) {
    const ih = h - T - B, y = (v) => T + ih - (v / M) * ih; let g = "";
    for (let i = 0; i <= ticks; i++) { const v = (M * i) / ticks, yy = r1(y(v)); g += `<line class="un-viz-grid" x1="${L}" x2="${w - R}" y1="${yy}" y2="${yy}"/><text class="un-viz-tick" x="${L - 8}" y="${r1(yy + 4)}" text-anchor="end">${fmt(v)}</text>`; }
    const step = every || Math.ceil(labels.length / 8);
    labels.forEach((lb, i) => { if (i % step === 0) g += `<text class="un-viz-tick" x="${r1(x(i))}" y="${h - 6}" text-anchor="middle">${lb}</text>`; });
    return { g, y };
  }
  const hit = (x, y, w, h, title) => `<rect class="un-viz-hit" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"><title>${title}</title></rect>`;

  function line({ labels, series, w = 560, h = 220, area = false, fmt = k, max, label = "Line chart", goal }) {
    const L = 44, R = 12, T = 12, B = 26, iw = w - L - R, ih = h - T - B, n = labels.length;
    const M = max || nice(Math.max(...series.flatMap((s) => s.data), goal ? goal.value : 0) * 1.08);
    const x = (i) => L + (n === 1 ? iw / 2 : (i * iw) / (n - 1));
    const { g, y } = axes({ w, h, L, R, T, B, M, fmt, labels, x });
    let marks = "";
    series.forEach((s, si) => {
      const pts = s.data.map((v, i) => `${r1(x(i))} ${r1(y(v))}`);
      const cls = s.cls || `s${si + 1}`;
      marks += `<g class="${cls}">${area ? `<path class="un-viz-area" fill-opacity="${series.length > 1 ? 0.1 : 0.16}" d="M${pts.join("L")}L${r1(x(n - 1))} ${T + ih}L${L} ${T + ih}Z"/>` : ""}<path class="un-viz-line" d="M${pts.join("L")}"${s.dashed ? ' stroke-dasharray="4 4"' : ""}/><circle class="un-viz-dot" cx="${r1(x(n - 1))}" cy="${r1(y(s.data[n - 1]))}" r="4"/></g>`;
    });
    const gl = goal ? `<line class="un-viz-goal" x1="${L}" x2="${w - R}" y1="${r1(y(goal.value))}" y2="${r1(y(goal.value))}"/><text class="un-viz-note" x="${w - R}" y="${r1(y(goal.value) - 6)}" text-anchor="end">${goal.label}</text>` : "";
    const cw = n > 1 ? iw / (n - 1) : iw;
    const hits = labels.map((lb, i) => hit(x(i) - cw / 2, T, cw, ih, `${lb}: ${series.map((s) => `${s.name} ${fmt(s.data[i])}`).join(", ")}`)).join("");
    return `${svgOpen(w, h, label)}${g}${gl}${marks}${hits}</svg>`;
  }

  function bars({ labels, series, w = 560, h = 220, fmt = k, max, label = "Bar chart", goal, highlight = -1, lineSeries, barWidth = 28 }) {
    const L = 44, R = 12, T = 12, B = 26, iw = w - L - R, ih = h - T - B, n = labels.length;
    const totals = labels.map((_, i) => series.reduce((a, s) => a + (s.data[i] || 0), 0));
    const M = max || nice(Math.max(...totals, goal ? goal.value : 0, ...(lineSeries ? lineSeries.data : [0])) * 1.08);
    const slot = iw / n, bw = Math.min(barWidth, slot * 0.6), x = (i) => L + slot * i + slot / 2;
    const { g, y } = axes({ w, h, L, R, T, B, M, fmt, labels, x, every: n > 12 ? 2 : 1 });
    let marks = "";
    labels.forEach((_, i) => {
      let acc = 0; const segs = series.map((s, si) => ({ v: s.data[i] || 0, cls: highlight >= 0 ? (i === highlight ? "s1" : "s0") : s.cls || `s${si + 1}` })).filter((s) => s.v > 0);
      segs.forEach((s, j) => {
        const y0 = y(acc) - (j > 0 ? 2 : 0), y1 = y(acc + s.v); acc += s.v; const bx = x(i) - bw / 2;
        marks += j === segs.length - 1 ? `<path class="un-viz-bar ${s.cls}" d="${topRounded(bx, y0, y1, bw)}"/>` : `<rect class="un-viz-bar ${s.cls}" x="${r1(bx)}" y="${r1(y1)}" width="${r1(bw)}" height="${r1(Math.max(0, y0 - y1))}"/>`;
      });
    });
    if (lineSeries) { const pts = lineSeries.data.map((v, i) => `${r1(x(i))} ${r1(y(v))}`); marks += `<g class="${lineSeries.cls || "s4"}"><path class="un-viz-line" d="M${pts.join("L")}"/>${lineSeries.data.map((v, i) => `<circle class="un-viz-dot" cx="${r1(x(i))}" cy="${r1(y(v))}" r="3.5"/>`).join("")}</g>`; }
    const gl = goal ? `<line class="un-viz-goal" x1="${L}" x2="${w - R}" y1="${r1(y(goal.value))}" y2="${r1(y(goal.value))}"/><text class="un-viz-note" x="${w - R}" y="${r1(y(goal.value) - 6)}" text-anchor="end">${goal.label}</text>` : "";
    const hits = labels.map((lb, i) => hit(L + slot * i, T, slot, ih, `${lb}: ${series.map((s) => `${s.name} ${fmt(s.data[i] || 0)}`).concat(lineSeries ? [`${lineSeries.name} ${fmt(lineSeries.data[i])}`] : []).join(", ")}`)).join("");
    return `${svgOpen(w, h, label)}${g}${marks}${gl}${hits}</svg>`;
  }

  const sparkline = (data, cls = "s1", w = 96, h = 32) => {
    const M = Math.max(...data), m = Math.min(...data), x = (i) => r1(2 + (i * (w - 4)) / (data.length - 1)), y = (v) => r1(h - 3 - ((v - m) / (M - m || 1)) * (h - 6));
    return `<svg class="un-viz un-spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g class="${cls}"><path class="un-viz-line" d="M${data.map((v, i) => `${x(i)} ${y(v)}`).join("L")}"/><circle class="un-viz-dot" cx="${x(data.length - 1)}" cy="${y(data[data.length - 1])}" r="3"/></g></svg>`;
  };

  const arc = (cx, cy, r, a0, a1) => { const p = (a) => [r1(cx + r * Math.cos(((a - 90) * Math.PI) / 180)), r1(cy + r * Math.sin(((a - 90) * Math.PI) / 180))]; const [x0, y0] = p(a0), [x1, y1] = p(Math.min(a1, a0 + 359.9)); return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
  function radial({ value, max = 100, size = 160, stroke = 12, cls = "s1", center, sub, label }) {
    const c = size / 2, r = c - stroke / 2 - 1;
    return `<svg class="un-viz un-radial" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${label || `${value} of ${max}`}"><circle class="un-viz-track" cx="${c}" cy="${c}" r="${r}" stroke-width="${stroke}"/><g class="${cls}"><path class="un-viz-arc" stroke-width="${stroke}" d="${arc(c, c, r, 0, (value / max) * 360)}"/></g><text class="un-viz-center" x="${c}" y="${c + (sub ? 2 : 7)}" text-anchor="middle">${center ?? value}</text>${sub ? `<text class="un-viz-sub" x="${c}" y="${c + 20}" text-anchor="middle">${sub}</text>` : ""}</svg>`;
  }
  function rings({ items, size = 180, stroke = 14, gap = 4 }) {
    const c = size / 2;
    return `<svg class="un-viz un-radial" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${items.map((it) => `${it.label} ${it.value} of ${it.max}`).join(", ")}">${items.map((it, i) => { const r = c - stroke / 2 - 1 - i * (stroke + gap); return `<circle class="un-viz-track" cx="${c}" cy="${c}" r="${r}" stroke-width="${stroke}"/><g class="s${i + 1}"><path class="un-viz-arc" stroke-width="${stroke}" d="${arc(c, c, r, 0, Math.min(1, it.value / it.max) * 360)}"/></g>`; }).join("")}</svg>`;
  }

  function radar({ axes: ax, series, size = 300, max = 100, label = "Radar chart" }) {
    const c = size / 2, R = c - 46, n = ax.length, pt = (i, v) => { const a = ((360 / n) * i - 90) * (Math.PI / 180); return [r1(c + Math.cos(a) * R * (v / max)), r1(c + Math.sin(a) * R * (v / max))]; };
    let g = "";
    [0.25, 0.5, 0.75, 1].forEach((f) => { g += `<polygon class="un-viz-grid" fill="none" points="${ax.map((_, i) => pt(i, f * max).join(",")).join(" ")}"/>`; });
    ax.forEach((a, i) => { const [x, y] = pt(i, max); const [lx, ly] = pt(i, max * 1.2); g += `<line class="un-viz-grid" x1="${c}" y1="${c}" x2="${x}" y2="${y}"/><text class="un-viz-tick" x="${lx}" y="${r1(ly + 4)}" text-anchor="${Math.abs(lx - c) < 4 ? "middle" : lx > c ? "start" : "end"}">${a}</text>`; });
    const marks = series.map((s, si) => `<g class="s${si + 1}"><polygon class="un-viz-area un-viz-line" fill-opacity="0.14" points="${s.data.map((v, i) => pt(i, v).join(",")).join(" ")}"><title>${s.name}: ${s.data.map((v, i) => `${ax[i]} ${v}`).join(", ")}</title></polygon>${s.data.map((v, i) => { const [x, y] = pt(i, v); return `<circle class="un-viz-dot" cx="${x}" cy="${y}" r="3.5"/>`; }).join("")}</g>`).join("");
    return `${svgOpen(size, size, label)}${g}${marks}</svg>`;
  }

  function scatter({ points, groups, w = 560, h = 260, xMax, yMax, xFmt = k, yFmt = k, xLabel, yLabel, label = "Scatter chart" }) {
    const L = 48, R = 12, T = 12, B = 38, iw = w - L - R, ih = h - T - B;
    const XM = xMax || nice(Math.max(...points.map((p) => p[0]))), YM = yMax || nice(Math.max(...points.map((p) => p[1])));
    const x = (v) => L + (v / XM) * iw, y = (v) => T + ih - (v / YM) * ih; let g = "";
    for (let i = 0; i <= 4; i++) { const yy = r1(y((YM * i) / 4)), xx = r1(x((XM * i) / 4)); g += `<line class="un-viz-grid" x1="${L}" x2="${w - R}" y1="${yy}" y2="${yy}"/><text class="un-viz-tick" x="${L - 8}" y="${r1(yy + 4)}" text-anchor="end">${yFmt((YM * i) / 4)}</text><text class="un-viz-tick" x="${xx}" y="${h - 22}" text-anchor="middle">${xFmt((XM * i) / 4)}</text>`; }
    if (xLabel) g += `<text class="un-viz-note" x="${L + iw / 2}" y="${h - 4}" text-anchor="middle">${xLabel}</text>`;
    if (yLabel) g += `<text class="un-viz-note" x="${L}" y="${T - 2}" text-anchor="start">${yLabel}</text>`;
    const marks = points.map(([a, b, gi, name]) => `<g class="s${gi + 1}"><circle class="un-viz-dot" cx="${r1(x(a))}" cy="${r1(y(b))}" r="5"><title>${name ? name + ": " : ""}${groups[gi]}, ${xFmt(a)}, ${yFmt(b)}</title></circle></g>`).join("");
    return `${svgOpen(w, h, label)}${g}${marks}</svg>`;
  }

  function sankey({ columns, links, w = 600, h = 280, fmt = k, label = "Sankey chart" }) {
    const nw = 12, gap = 14, T = 8, B = 8, ih = h - T - B, colX = (ci) => r1(ci * ((w - 150 - nw) / (columns.length - 1)) + (ci === 0 ? 0 : 0));
    const val = {}; columns.flat().forEach((n) => (val[n] = 0));
    const outs = {}, ins = {}; links.forEach(([a, b, v]) => { outs[a] = (outs[a] || 0) + v; ins[b] = (ins[b] || 0) + v; });
    columns.flat().forEach((n) => (val[n] = Math.max(outs[n] || 0, ins[n] || 0)));
    const scale = Math.min(...columns.map((col) => (ih - gap * (col.length - 1)) / col.reduce((a, n) => a + val[n], 0)));
    const pos = {}; columns.forEach((col, ci) => { let yy = T; col.forEach((n, ni) => { pos[n] = { x: colX(ci) + 70, y: yy, h: val[n] * scale, ci, cls: ci === 0 ? `s${ni + 1}` : "s0" }; yy += val[n] * scale + gap; }); });
    const outOff = {}, inOff = {}; let paths = "";
    links.forEach(([a, b, v]) => { const A = pos[a], Bn = pos[b], th = v * scale, ys = A.y + (outOff[a] || 0), yt = Bn.y + (inOff[b] || 0); outOff[a] = (outOff[a] || 0) + th; inOff[b] = (inOff[b] || 0) + th; const x0 = A.x + nw, x1 = Bn.x, xm = r1((x0 + x1) / 2); paths += `<g class="${A.ci === 0 ? A.cls : "s0"}"><path class="un-viz-link" fill-opacity="0.22" d="M${x0} ${r1(ys)}C${xm} ${r1(ys)} ${xm} ${r1(yt)} ${x1} ${r1(yt)}V${r1(yt + th)}C${xm} ${r1(yt + th)} ${xm} ${r1(ys + th)} ${x0} ${r1(ys + th)}Z"><title>${a} → ${b}: ${fmt(v)}</title></path></g>`; });
    let nodes = ""; Object.entries(pos).forEach(([n, p]) => { const last = p.ci === columns.length - 1; nodes += `<g class="${p.cls}"><rect class="un-viz-node" x="${p.x}" y="${r1(p.y)}" width="${nw}" height="${r1(Math.max(2, p.h))}" rx="2"/></g><text class="un-viz-label" x="${last ? p.x + nw + 8 : p.x - 8}" y="${r1(p.y + p.h / 2 - 1)}" text-anchor="${last ? "start" : "end"}">${n}</text><text class="un-viz-tick" x="${last ? p.x + nw + 8 : p.x - 8}" y="${r1(p.y + p.h / 2 + 12)}" text-anchor="${last ? "start" : "end"}">${fmt(val[n])}</text>`; });
    return `${svgOpen(w, h, label)}${paths}${nodes}</svg>`;
  }

  const lvl = (v, max) => (v <= 0 ? 0 : Math.min(4, Math.ceil((v / max) * 4)));
  function heatmap({ rows, cols, data, fmt = (v) => v, label = "Heatmap" }) {
    const max = Math.max(...data.flat());
    return `<div class="un-heatmap" role="img" aria-label="${label}" style="grid-template-columns:auto repeat(${cols.length},1fr)"><span></span>${cols.map((c) => `<span class="un-heatmap-col">${c}</span>`).join("")}${rows.map((r, ri) => `<span class="un-heatmap-row">${r}</span>${data[ri].map((v, ci) => `<span class="un-heat un-lvl-${lvl(v, max)}" title="${r} ${cols[ci]}: ${fmt(v)}"></span>`).join("")}`).join("")}</div>`;
  }
  const scaleLegend = (lo = "Less", hi = "More") => `<div class="un-scale-legend"><span>${lo}</span>${[0, 1, 2, 3, 4].map((l) => `<i class="un-heat un-lvl-${l}"></i>`).join("")}<span>${hi}</span></div>`;
  function contributions({ weeks = 26, seed = 7 }) {
    let s = seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]; let cells = "";
    for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) { const base = d === 0 || d === 6 ? 0.25 : 0.7; const v = Math.floor(rnd() * 12 * base * (0.6 + w / weeks)); cells += `<span class="un-heat un-lvl-${lvl(v, 9)}" title="Week ${w + 1}, ${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]}: ${v} contributions"></span>`; }
    return `<div class="un-contrib" role="img" aria-label="Contributions over ${weeks} weeks"><div class="un-contrib-months">${months.map((m) => `<span>${m}</span>`).join("")}</div><div class="un-contrib-body"><div class="un-contrib-days"><span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span></div><div class="un-contrib-grid" style="grid-template-columns:repeat(${weeks},1fr)">${cells}</div></div></div>`;
  }

  const barList = (items, fmt = k) => { const max = Math.max(...items.map((i) => i[1])); return `<div class="un-barlist">${items.map(([l, v, ic]) => `<div class="un-barlist-row"><span class="un-barlist-track"><span class="un-barlist-bar" style="width:${r1((v / max) * 100)}%"></span><span class="un-barlist-label">${ic ? I(ic, 14) : ""}${l}</span></span><span class="un-barlist-value">${fmt(v)}</span></div>`).join("")}</div>`; };
  const funnel = (stages, fmt = k) => `<ol class="un-funnel">${stages.map(([l, v], i) => `<li><div class="un-funnel-head"><span>${l}</span><b>${fmt(v)}</b></div><div class="un-funnel-track"><span class="un-funnel-bar" style="width:${r1((v / stages[0][1]) * 100)}%"></span></div><small>${i === 0 ? "Entry" : `${r1((v / stages[i - 1][1]) * 100)}% from previous step`}</small></li>`).join("")}</ol>`;
  const stageBar = (stages, fmt = k) => { const total = stages.reduce((a, s) => a + s[1], 0); return `<div class="un-stagebar" role="img" aria-label="${stages.map(([l, v]) => `${l} ${fmt(v)}`).join(", ")}">${stages.map(([l, v], i) => `<span class="un-stagebar-seg s${(i % 4) + 1}" style="flex:${v}" title="${l}: ${fmt(v)}"></span>`).join("")}</div><ul class="un-stagebar-key">${stages.map(([l, v], i) => `<li><i class="s${(i % 4) + 1}"></i><span>${l}</span><b>${fmt(v)}</b><small>${r1((v / total) * 100)}%</small></li>`).join("")}</ul>`; };
  const meter = (label, value, max, opts = {}) => { const p = (value / max) * 100; const tone = opts.tone || (p >= 90 ? "danger" : p >= 75 ? "warning" : ""); return `<div class="un-meter"><div class="un-meter-head"><span>${label}</span><b>${opts.text || `${r1(p)}%`}</b></div><div class="un-meter-track" role="meter" aria-label="${label}" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="${max}"><span class="un-meter-fill${tone ? " un-meter-fill--" + tone : ""}" style="width:${r1(p)}%"></span></div>${opts.helper ? `<small>${opts.helper}</small>` : ""}</div>`; };

  const legend = (names, start = 1) => `<div class="un-legend">${names.map((n, i) => `<span><i class="s${typeof n === "object" ? n[1] : i + start}"></i>${typeof n === "object" ? n[0] : n}</span>`).join("")}</div>`;
  const dataTable = (labels, series, fmt = k, first = "Period") => `<details class="un-viz-data"><summary>Show data</summary><table class="un-table"><thead><tr><th>${first}</th>${series.map((s) => `<th class="un-num">${s.name}</th>`).join("")}</tr></thead><tbody>${labels.map((l, i) => `<tr><td>${l}</td>${series.map((s) => `<td class="un-num">${fmt(s.data[i])}</td>`).join("")}</tr>`).join("")}</tbody></table></details>`;
  function card({ title, value, delta, down, period, body, legend: lg, table, foot, width }) {
    return `<figure class="un-card un-chartcard"${width ? ` style="width:${width}px"` : ""}><figcaption class="un-chartcard-head"><div><span class="un-chartcard-title">${title}</span>${value ? `<div class="un-chartcard-value">${value}${delta ? `<span class="un-kpi-delta${down ? " un-kpi-delta--down" : ""}">${I(down ? "arrow-down" : "arrow-up", 12)}${delta}</span>` : ""}</div>` : ""}</div>${period ? `<button class="un-btn un-btn--default un-btn--compact">${period}${I("chevron-down")}</button>` : ""}</figcaption>${lg ? legend(lg) : ""}<div class="un-chartcard-body">${body}</div>${foot ? `<div class="un-chartcard-foot">${foot}</div>` : ""}${table || ""}</figure>`;
  }

  window.CH = { line, bars, sparkline, radial, rings, radar, scatter, sankey, heatmap, scaleLegend, contributions, barList, funnel, stageBar, meter, legend, dataTable, card, k, money, pct };

  // ---------------- Chart components ----------------
  const SRC = "https://atlassian.design/foundations/color";
  const weeks = ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8", "W9", "W10", "W11", "W12"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const visits = { name: "This quarter", data: [4.2, 4.8, 4.5, 5.6, 6.1, 5.9, 6.8, 7.4, 7.1, 8.2, 8.8, 9.4].map((v) => v * 1000) };
  const visitsPrev = { name: "Last quarter", data: [3.8, 4.1, 4.4, 4.2, 4.9, 5.2, 5.0, 5.6, 6.0, 5.8, 6.4, 6.9].map((v) => v * 1000) };
  const rev = { name: "Revenue", data: [42, 48, 45, 53, 58, 61, 57, 66, 71, 69, 78, 84].map((v) => v * 1000) };
  const target = { name: "Target", data: [45, 47, 49, 51, 53, 55, 58, 60, 63, 66, 69, 72].map((v) => v * 1000), cls: "s4" };
  const common = (o) => Object.assign({ specs: [["Series colours", "--un-series-1 to 4: chart.categorical 1–4 (light); bold ramp steps in dark"], ["Marks", "2px lines, 4px rounded bar tops, 2px gaps between stacked segments"], ["Axis text", "11px, color.text.subtlest; gridlines color.border"]], dos: ["Start the value axis at zero for bars.", "Name every series in a legend when there are two or more.", "Offer the numbers as a table."], donts: ["Don't put two value scales on one chart.", "Don't use success or danger colours as series."], a11y: ["The SVG has role=img and a label; each column carries a hover title.", "“Show data” reveals the same numbers as a table."] }, o);

  const chartEntries = [
    common({ id: "line-chart", name: "Line chart", category: "Charts", source: SRC, summary: "Line charts show change over time for one to four continuous series.",
      examples: [{ title: "Two series with legend", desc: "Current period solid, comparison period as the second series. Hover a week for both values.", html: card({ title: "Weekly sessions", value: "9.4k", delta: "36% vs last quarter", period: "12 weeks", lg: [visits.name, visitsPrev.name], body: line({ labels: weeks, series: [visits, visitsPrev], label: "Weekly sessions, two quarters" }), table: dataTable(weeks, [visits, visitsPrev]), width: 600 }) },
        { title: "With a goal line", desc: "A dashed reference line with a direct label marks the target.", html: card({ title: "Daily active users", value: "12.8k", delta: "4.1%", body: line({ labels: days, series: [{ name: "Active users", data: [9800, 10400, 11900, 12100, 12800, 8200, 7900] }], goal: { value: 12000, label: "Goal 12k" }, label: "Daily active users this week" }), width: 600 }) }] }),
    common({ id: "area-chart", name: "Area chart", category: "Charts", source: SRC, summary: "Area charts emphasise volume over time. Use one series, or two that don't hide each other.",
      examples: [{ title: "Single series", desc: "A light fill under a 2px line. The latest value gets an end dot.", html: card({ title: "Storage used", value: "8.4 TB", delta: "1.2 TB this quarter", period: "This year", body: line({ labels: months, series: [{ name: "Storage (TB)", data: [3.1, 3.4, 3.9, 4.2, 4.8, 5.1, 5.6, 6.2, 6.7, 7.3, 7.9, 8.4] }], area: true, fmt: (v) => r1(v) + " TB", label: "Storage used per month" }), width: 600 }) }] }),
    common({ id: "combo-chart", name: "Combo chart", category: "Charts", source: SRC, summary: "A combo chart overlays a line on bars when both measure the same thing in the same unit, like revenue against target.",
      examples: [{ title: "Revenue against target", desc: "Bars for actuals, a line for the plan. Both use dollars, so one axis is enough.", html: card({ title: "Monthly revenue", value: "$84k", delta: "17% above target", period: "2026", lg: [["Revenue", 1], ["Target", 4]], body: bars({ labels: months, series: [rev], lineSeries: target, fmt: money, label: "Monthly revenue against target" }), table: dataTable(months, [rev, target], money, "Month"), width: 600 }) }] }),
    common({ id: "bar-list", name: "Bar list", category: "Charts", source: SRC, summary: "A ranked list with proportional bars behind each label. Ideal for top pages, sources or countries.",
      examples: [{ title: "Top referrers", desc: "Labels sit on a tinted bar so they stay readable; values align right in tabular figures.", html: card({ title: "Top sources", value: "48.2k visits", body: barList([["Search", 18400, "search"], ["Direct", 12100, "link"], ["Newsletter", 7600, "mail"], ["Social", 5900, "share"], ["Partners", 4200, "users"]]), width: 420 }) }] }),
    common({ id: "funnel-chart", name: "Funnel chart", category: "Charts", source: SRC, summary: "A funnel shows how many people make it through each step, and the drop between steps.",
      examples: [{ title: "Sign-up funnel", desc: "Bars are proportional to the first step; each row states its conversion from the step before.", html: card({ title: "Trial conversion", value: "6.1%", delta: "0.8 pts", period: "Last 30 days", body: funnel([["Visited pricing", 24800], ["Started trial", 6200], ["Invited a teammate", 3100], ["Created a project", 2400], ["Upgraded", 1510]]), width: 480 }) }] }),
    common({ id: "heatmap-chart", name: "Heatmap", category: "Charts", source: SRC, summary: "A heatmap shows intensity across two dimensions using one hue from light to dark.",
      examples: [{ title: "Activity by day and hour", desc: "Five steps of one hue, with a Less → More key. Hover a cell for its value.", html: card({ title: "When people use the app", body: heatmap({ rows: days, cols: ["6a", "8a", "10a", "12p", "2p", "4p", "6p", "8p", "10p"], data: [[2, 9, 14, 11, 13, 12, 6, 3, 1], [3, 10, 15, 12, 14, 13, 7, 4, 1], [2, 11, 16, 13, 15, 12, 6, 3, 2], [3, 10, 14, 12, 13, 11, 6, 4, 1], [2, 8, 12, 10, 10, 8, 5, 3, 1], [0, 2, 4, 5, 5, 4, 3, 2, 1], [0, 1, 3, 4, 4, 3, 2, 2, 1]], fmt: (v) => v * 120 + " sessions", label: "Sessions by weekday and hour" }), foot: scaleLegend(), width: 560 }) }] }),
    common({ id: "contributions-chart", name: "Contributions", category: "Charts", source: SRC, summary: "A calendar heatmap with one square per day, for streaks and activity over months.",
      examples: [{ title: "Six months of activity", desc: "Weeks run left to right, days top to bottom. Weekends are lighter by nature, not by colour choice.", html: card({ title: "Contributions", value: "1,206", delta: "in the last 6 months", body: contributions({}), foot: scaleLegend(), width: 640 }) }] }),
    common({ id: "radar-chart", name: "Radar chart", category: "Charts", source: SRC, summary: "A radar chart compares a few entities across five to eight shared measures.",
      examples: [{ title: "Two teams compared", desc: "Two series at most; fills are light so overlaps stay readable, and a legend names them.", html: card({ title: "Team health", lg: ["Platform", "Mobile"], body: radar({ axes: ["Velocity", "Quality", "Focus", "Ownership", "Morale", "Delivery"], series: [{ name: "Platform", data: [82, 74, 66, 88, 70, 79] }, { name: "Mobile", data: [64, 86, 78, 70, 84, 68] }], label: "Team health for Platform and Mobile" }), width: 380 }) }] }),
    common({ id: "radial-chart", name: "Radial chart", category: "Charts", source: SRC, summary: "A radial chart shows one value as progress around a ring: a goal, a score or a quota.",
      examples: [{ title: "Single goal", desc: "The number sits in the centre; the arc starts at 12 o'clock.", html: card({ title: "Quarterly goal", body: `<div style="display:flex;justify-content:center">${radial({ value: 72, center: "72%", sub: "of $1.2M", label: "72 percent of quarterly goal" })}</div>`, foot: "<span>$864k closed</span><span>$336k to go</span>", width: 260 }) },
        { title: "Variants", desc: "Smaller rings in a row compare a handful of related goals.", html: `<div class="un-row" style="gap:24px">${[["Onboarding", 92, "s1"], ["Activation", 64, "s2"], ["Retention", 81, "s3"]].map(([l, v, c]) => `<div class="un-stack" style="align-items:center">${radial({ value: v, size: 112, stroke: 10, cls: c, center: v + "%", label: `${l} ${v} percent` })}<span class="un-text-subtle">${l}</span></div>`).join("")}</div>` }] }),
    common({ id: "activity-rings", name: "Activity rings", category: "Charts", source: SRC, summary: "Concentric rings track a few daily goals at once.",
      examples: [{ title: "Daily goals", desc: "Each ring is one goal in its own series colour, explained by the list beside it.", html: card({ title: "Today", body: `<div class="un-rings">${rings({ items: [{ label: "Focus time", value: 5.2, max: 6 }, { label: "Meetings", value: 2.5, max: 4 }, { label: "Reviews", value: 7, max: 8 }] })}<ul class="un-rings-key"><li><i class="s1"></i><span>Focus time</span><b>5.2 / 6 h</b></li><li><i class="s2"></i><span>Meetings</span><b>2.5 / 4 h</b></li><li><i class="s3"></i><span>Reviews</span><b>7 / 8</b></li></ul></div>`, width: 440 }) }] }),
    common({ id: "sankey-chart", name: "Sankey chart", category: "Charts", source: SRC, summary: "A sankey shows how a quantity flows between stages, with band widths proportional to volume.",
      examples: [{ title: "Traffic to outcome", desc: "Sources take the series colours; later stages are neutral so flows stay traceable. Hover a band for its value.", html: card({ title: "Where sign-ups come from", body: sankey({ columns: [["Search", "Direct", "Referral"], ["Pricing", "Docs"], ["Signed up", "Left"]], links: [["Search", "Pricing", 3200], ["Search", "Docs", 1800], ["Direct", "Pricing", 1900], ["Direct", "Docs", 700], ["Referral", "Pricing", 1100], ["Referral", "Docs", 300], ["Pricing", "Signed up", 2300], ["Pricing", "Left", 3900], ["Docs", "Signed up", 600], ["Docs", "Left", 2200]], label: "Visits from source through page to outcome" }), width: 640 }) }] }),
    common({ id: "scatter-chart", name: "Scatter chart", category: "Charts", source: SRC, summary: "A scatter chart shows the relationship between two measures, one dot per item.",
      examples: [{ title: "Two groups", desc: "Dots are 10px with a 2px surface ring so overlaps stay visible.", html: card({ title: "Deal size vs. sales cycle", lg: ["Self-serve", "Sales-led"], body: scatter({ points: [[8, 3, 0], [12, 4, 0], [15, 6, 0], [9, 5, 0], [18, 7, 0], [22, 6, 0], [11, 2, 0], [14, 4, 0], [40, 22, 1], [55, 30, 1], [62, 41, 1], [48, 26, 1], [70, 38, 1], [36, 18, 1], [80, 52, 1], [66, 35, 1]], groups: ["Self-serve", "Sales-led"], xFmt: (v) => "$" + v + "k", yFmt: (v) => v + "d", xLabel: "Deal size", yLabel: "Days to close", label: "Deal size against days to close" }), width: 600 }) }] }),
    common({ id: "stage-bars", name: "Stage bars", category: "Charts", source: SRC, summary: "One segmented bar shows how a whole splits across ordered stages, with a key that gives exact numbers.",
      examples: [{ title: "Pipeline by stage", desc: "2px gaps separate segments; the key repeats each value and its share.", html: card({ title: "Open pipeline", value: "$2.4M", period: "This quarter", body: stageBar([["Qualified", 920000], ["Proposal", 640000], ["Negotiation", 510000], ["Closing", 330000]], money), width: 520 }) }] }),
    common({ id: "sleep-score", name: "Sleep score", category: "Charts", source: SRC, summary: "A score card: one radial headline with the measures that make it up.",
      examples: [{ title: "Score with breakdown", desc: "The ring carries the total; meters show each contributing measure against its maximum.", html: card({ title: "Sleep score", value: "Good", period: "Last night", body: `<div class="un-score">${radial({ value: 86, center: "86", sub: "of 100", size: 132, label: "Sleep score 86 of 100" })}<div class="un-stack" style="flex:1">${meter("Duration · 7h 40m", 46, 50, { text: "46/50", tone: "success" })}${meter("Bedtime · 15 min early", 27, 30, { text: "27/30", tone: "success" })}${meter("Restlessness · 3 wake-ups", 13, 20, { text: "13/20" })}</div></div>`, width: 460 }) }] }),
    common({ id: "steps-chart", name: "Steps", category: "Charts", source: SRC, summary: "Daily totals against a goal, with today highlighted.",
      examples: [{ title: "Week with goal", desc: "Bars are neutral except today; the goal is a labelled reference line.", html: card({ title: "Steps", value: "58,420", delta: "this week", period: "7 – 13 Dec", body: bars({ labels: days, series: [{ name: "Steps", data: [8200, 10400, 7600, 11800, 9300, 6100, 5020] }], highlight: 6, goal: { value: 9000, label: "Goal 9k" }, label: "Daily steps this week" }), width: 520 }) }] }),
    common({ id: "earnings-chart", name: "Earnings", category: "Charts", source: SRC, summary: "An earnings card: the period total, its change, and the trend behind it.",
      examples: [{ title: "Earnings this year", desc: "A single area series with the total as the headline and payout rows below.", html: card({ title: "Earnings", value: "$128,460", delta: "22% vs 2025", period: "2026", body: line({ labels: months, series: [{ name: "Earnings", data: [6.8, 7.4, 8.1, 8.6, 9.9, 10.2, 10.8, 11.4, 12.2, 13.1, 14.6, 15.4].map((v) => v * 1000) }], area: true, fmt: money, h: 180, label: "Monthly earnings 2026" }), foot: "<span>Next payout 15 Dec</span><b>$15,380</b>", width: 600 }) }] }),
    common({ id: "revenue-chart", name: "Revenue", category: "Charts", source: SRC, summary: "Revenue by month as stacked bars, split by plan.",
      examples: [{ title: "Revenue by plan", desc: "Three stacked series in fixed order with 2px gaps and a legend.", html: card({ title: "Revenue", value: "$84.2k", delta: "8.6% MoM", period: "Last 6 months", lg: ["Team", "Business", "Enterprise"], body: bars({ labels: months.slice(6), series: [{ name: "Team", data: [21, 22, 24, 23, 26, 27].map((v) => v * 1000) }, { name: "Business", data: [18, 20, 21, 24, 25, 28].map((v) => v * 1000) }, { name: "Enterprise", data: [17, 19, 22, 24, 26, 29].map((v) => v * 1000) }], fmt: money, barWidth: 36, label: "Revenue by plan, last six months" }), width: 600 }) }] }),
    common({ id: "orders-chart", name: "Orders", category: "Charts", source: SRC, summary: "Orders over time compared with the same period last year.",
      examples: [{ title: "Year over year", desc: "This year in series 1, last year in series 2. Hover a month for both.", html: card({ title: "Orders", value: "3,912", delta: "12% YoY", period: "2026", lg: ["2026", "2025"], body: line({ labels: months, series: [{ name: "2026", data: [220, 241, 260, 288, 302, 318, 296, 331, 354, 362, 389, 412] }, { name: "2025", data: [198, 210, 232, 240, 262, 271, 268, 290, 301, 318, 334, 351] }], label: "Orders per month, 2026 and 2025" }), width: 600 }) }] }),
    common({ id: "most-active-days", name: "Most active days", category: "Charts", source: SRC, summary: "Totals by weekday with the busiest day highlighted, so the answer reads at a glance.",
      examples: [{ title: "Highlight the peak", desc: "One accent bar, the rest neutral. The headline names the day in words.", html: card({ title: "Most active day", value: "Wednesday", period: "Last 90 days", body: bars({ labels: days, series: [{ name: "Sessions", data: [3120, 3480, 3910, 3560, 3010, 1240, 980] }], highlight: 2, barWidth: 34, label: "Sessions by weekday" }), width: 520 }) }] }),
  ];
  const old = window.REG_WEB.find((c) => c.id === "chart");
  if (old) { old.name = "Bar chart"; old.category = "Charts"; old.examples.push({ title: "Built from data", desc: "The same chart from CH.bars(): stacked series, 2px gaps, rounded tops, a hover title per column.", html: card({ title: "Issues closed per week", lg: ["Stories", "Bugs", "Tasks"], body: bars({ labels: weeks.slice(0, 8), series: [{ name: "Stories", data: [12, 15, 11, 18, 16, 20, 19, 22] }, { name: "Bugs", data: [6, 4, 7, 5, 6, 3, 5, 4] }, { name: "Tasks", data: [4, 6, 5, 4, 7, 6, 8, 5] }], label: "Issues closed per week by type" }), width: 560 }) }); }
  const idx = window.REG_WEB.indexOf(old);
  window.REG_WEB.splice(idx >= 0 ? idx + 1 : window.REG_WEB.length, 0, ...chartEntries);
})();
