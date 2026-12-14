// Sutra documentation site: routing, rendering, code generation and Figma export.
(function () {
  "use strict";
  const I = window.ic;
  const T = window.TOKENS;
  const REPO = "https://github.com/kushagraathale/designsystem";
  const PKG = "designsystem";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const pascal = (s) => s.replace(/[^A-Za-z0-9]+/g, " ").trim().split(" ").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
  const kebab = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const P = {
    web: { key: "web", label: "Web", long: "Web", basis: "Atlassian Design System", basisUrl: "https://atlassian.design", reg: window.REG_WEB, root: "un-root", canvas: "canvas--web", thumb: "card-thumb--web", bundle: "dist/sutra-web.css", sheet: "packages/web/components.css", prefix: "un", chip: "chip--web" },
    ios: { key: "ios", label: "Mobile", long: "Mobile (iOS)", basis: "Apple Human Interface Guidelines", basisUrl: "https://developer.apple.com/design/human-interface-guidelines", reg: window.REG_IOS, root: "ios-root", canvas: "canvas--ios", thumb: "card-thumb--ios", bundle: "dist/sutra-ios.css", sheet: "packages/ios/components.css", prefix: "ios", chip: "chip--ios" },
  };
  const FOUNDATIONS = [
    ["color", "Color", "palette"], ["typography", "Typography", "type"], ["spacing", "Spacing", "ruler"], ["radius", "Radius", "corner"],
    ["elevation", "Elevation and materials", "stack"], ["motion", "Motion", "motion"], ["iconography", "Iconography", "star"], ["layout", "Layout", "apps"], ["accessibility", "Accessibility", "accessibility"],
  ];
  const START = [["installation", "Installation"], ["figma", "Figma workflow"], ["tokens", "Design tokens"], ["about", "About and credits"]];
  const counts = { web: P.web.reg.length, ios: P.ios.reg.length, tokens: T.web.colors.length + T.ios.colors.length + T.web.spacing.length + T.web.radius.length + T.web.type.length + T.ios.type.length + T.ios.space.length + T.ios.radius.length + T.web.motion.length + T.ios.motion.length };

  // ---------------------------------------------------------------- theme
  const setTheme = (t) => { document.documentElement.dataset.theme = t; localStorage.setItem("sutra-theme", t); $("#theme-btn").innerHTML = I(t === "dark" ? "sun" : "moon", 18); };
  setTheme(localStorage.getItem("sutra-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("#theme-btn").addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

  // ---------------------------------------------------------------- toast & clipboard
  let toastT;
  const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600); };
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy"); ta.remove(); return ok;
    }
  }
  const download = (name, text, type = "image/svg+xml") => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };

  // ================================================================ CODE GENERATION
  const VOID = new Set(["input", "img", "br", "hr", "meta", "link", "source", "area", "col", "embed", "track", "wbr"]);
  const BOOL = new Set(["disabled", "checked", "open", "hidden", "required", "multiple", "selected", "readonly", "autofocus"]);
  const JSX_ATTR = { class: "className", for: "htmlFor", tabindex: "tabIndex", readonly: "readOnly", maxlength: "maxLength", colspan: "colSpan", rowspan: "rowSpan", autocomplete: "autoComplete", autofocus: "autoFocus" };
  const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const parse = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content; };
  const styleObj = (v) => "{ " + v.split(";").map((d) => d.trim()).filter(Boolean).map((d) => { const i = d.indexOf(":"); const k = d.slice(0, i).trim(); const val = d.slice(i + 1).trim(); return `${k.startsWith("--") ? JSON.stringify(k) : camel(k)}: ${JSON.stringify(val)}`; }).join(", ") + " }";
  const jsxText = (s) => s.replace(/[{}<>]/g, (c) => `{"${c}"}`);
  const htmlText = (s, ng) => { let o = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); if (ng) o = o.replace(/\{/g, "&#123;").replace(/\}/g, "&#125;").replace(/@/g, "&#64;"); return o; };

  function attrs(el, mode) {
    const out = [];
    for (const a of el.attributes) {
      let n = a.name, v = a.value;
      if (mode === "jsx") {
        if (n === "style") { out.push(`style={${styleObj(v)}}`); continue; }
        if (n.startsWith("on")) { if (n === "onsubmit") out.push("onSubmit={(e) => e.preventDefault()}"); continue; }
        if (n === "checked") { out.push("defaultChecked"); continue; }
        if (n === "value" && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) { out.push(`defaultValue=${JSON.stringify(v)}`); continue; }
        if (JSX_ATTR[n]) n = JSX_ATTR[n];
        else if (!/^(aria|data)-/.test(n) && n.includes("-")) n = camel(n);
        if (v === "" && BOOL.has(a.name)) { out.push(n); continue; }
        out.push(v.includes('"') ? `${n}={${JSON.stringify(v)}}` : `${n}="${v}"`);
      } else {
        if (n.startsWith("on")) { if (n === "onsubmit") out.push(mode === "ng" ? '(submit)="$event.preventDefault()"' : 'onsubmit="return false"'); continue; }
        if (v === "" && BOOL.has(n)) { out.push(n); continue; }
        out.push(`${n}="${v.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`);
      }
    }
    return out.length ? " " + out.join(" ") : "";
  }

  function printNodes(nodes, depth, mode, inPre = false) {
    const pad = "  ".repeat(depth), lines = [];
    const list = [...nodes];
    list.forEach((n, i) => {
      if (n.nodeType === 3) {
        const raw = inPre ? n.textContent : n.textContent.replace(/\s+/g, " ");
        if (!inPre && !raw.trim()) return;
        if (inPre) { lines.push(mode === "jsx" ? n.textContent.split("\n").map(jsxText).join('{"\\n"}') : htmlText(n.textContent, mode === "ng")); return; }
        const t = raw.trim();
        const lead = /^\s/.test(raw) && i > 0, trail = /\s$/.test(raw) && i < list.length - 1;
        if (mode === "jsx") { if (lead) lines.push(pad + '{" "}'); lines.push(pad + jsxText(t)); if (trail) lines.push(pad + '{" "}'); }
        else lines.push(pad + htmlText(t, mode === "ng"));
        return;
      }
      if (n.nodeType !== 1) return;
      const tag = n.tagName.toLowerCase().replace("viewbox", "viewBox");
      const realTag = n.namespaceURI === "http://www.w3.org/2000/svg" ? n.localName : tag;
      const a = attrs(n, mode);
      if (inPre) { lines.push(VOID.has(realTag) ? `<${realTag}${a}${mode === "jsx" ? " /" : ""}>` : `<${realTag}${a}>${printNodes(n.childNodes, 0, mode, true).join("")}</${realTag}>`); return; }
      const kids = [...n.childNodes].filter((c) => !(c.nodeType === 3 && !c.textContent.trim()));
      if (VOID.has(realTag)) { lines.push(`${pad}<${realTag}${a}${mode === "jsx" ? " /" : ""}>`); return; }
      if (realTag === "textarea" && mode === "jsx") { lines.push(`${pad}<textarea${a} defaultValue=${JSON.stringify(n.textContent)} />`); return; }
      if (!kids.length) { lines.push(mode === "jsx" || n.namespaceURI === "http://www.w3.org/2000/svg" ? `${pad}<${realTag}${a} />` : `${pad}<${realTag}${a}></${realTag}>`); return; }
      if (realTag === "pre") { lines.push(`${pad}<pre${a}>${printNodes(n.childNodes, 0, mode, true).join("")}</pre>`); return; }
      if (kids.length === 1 && kids[0].nodeType === 3 && (`${pad}<${realTag}${a}>${kids[0].textContent.trim()}</${realTag}>`).length < 110) {
        const t = kids[0].textContent.replace(/\s+/g, " ").trim();
        lines.push(`${pad}<${realTag}${a}>${mode === "jsx" ? jsxText(t) : htmlText(t, mode === "ng")}</${realTag}>`); return;
      }
      lines.push(`${pad}<${realTag}${a}>`, ...printNodes(n.childNodes, depth + 1, mode), `${pad}</${realTag}>`);
    });
    return lines;
  }
  const wrap = (p, html) => `<div class="${p.root}">${html}</div>`;
  function genReact(p, comp, ex) {
    const name = pascal(`${comp.name} ${ex.title}`).replace(/^(\d)/, "X$1");
    const body = printNodes(parse(wrap(p, ex.html)).childNodes, 2, "jsx").join("\n");
    return `import "${PKG}/${p.bundle}"; // once, in your app entry\nimport "${PKG}/dist/sutra.js";   // interactions, once\n\nexport function ${name}() {\n  return (\n${body}\n  );\n}\n`;
  }
  function genAngular(p, comp, ex) {
    const name = pascal(`${comp.name} ${ex.title}`).replace(/^(\d)/, "X$1");
    const body = printNodes(parse(wrap(p, ex.html)).childNodes, 2, "ng").join("\n").replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
    return `// angular.json → "styles": ["node_modules/${PKG}/${p.bundle}"]\n//                "scripts": ["node_modules/${PKG}/dist/sutra.js"]\nimport { Component } from "@angular/core";\n\n@Component({\n  selector: "${p.prefix}-${kebab(comp.id + " " + ex.title)}",\n  standalone: true,\n  template: \`\n${body}\n  \`,\n})\nexport class ${name}Component {}\n`;
  }
  const genHTML = (p, ex) => `<link rel="stylesheet" href="${PKG}/${p.bundle}">\n<script src="${PKG}/dist/sutra.js" defer></script>\n\n` + printNodes(parse(wrap(p, ex.html)).childNodes, 0, "html").join("\n") + "\n";
  function genCSS(p, ex) {
    const classes = new Set([p.root]);
    parse(ex.html).querySelectorAll("[class]").forEach((el) => el.classList.forEach((c) => classes.add(c)));
    const sheet = [...document.styleSheets].find((s) => s.href && s.href.endsWith(p.sheet));
    let rules = [];
    try { rules = [...sheet.cssRules]; } catch (e) { return `/* Open the site over http(s) to see extracted CSS.\n   Full stylesheet: ${p.sheet} */`; }
    const used = [], frames = new Set();
    for (const r of rules) {
      if (r.selectorText) {
        const hit = [...classes].some((c) => new RegExp(`\\.${c.replace(/[-]/g, "\\-")}(?![\\w-])`).test(r.selectorText));
        if (hit) { used.push(r); (r.cssText.match(/animation:\s*([\w-]+)/g) || []).forEach((m) => frames.add(m.split(/:\s*/)[1])); }
      }
    }
    for (const r of rules) if (r.type === 7 && frames.has(r.name)) used.push(r);
    const fmt = (r) => { if (r.type === 7) return r.cssText; const m = r.cssText.match(/^([^{]*)\{([\s\S]*)\}$/); if (!m) return r.cssText; const decls = m[2].trim().split(/;\s*(?=[-a-z]+\s*:)/).map((d) => d.replace(/;$/, "").trim()).filter(Boolean); return `${m[1].trim()} {\n${decls.map((d) => `  ${d};`).join("\n")}\n}`; };
    return `/* Extracted from ${p.sheet}. Needs the tokens in packages/tokens/${p.key === "web" ? "web" : "ios"}.css */\n\n` + used.map(fmt).join("\n\n") + "\n";
  }

  function highlight(code) {
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|("(?:[^"\\\n]|\\.)*")|(<\/?[A-Za-z][\w.-]*|\/?>)|\b(import|export|default|function|return|const|class|from|standalone|template|selector|styles)\b|([A-Za-z_:@()[\]$.-]+)(?==)/g;
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      const cls = m[1] ? "tk-c" : m[2] ? "tk-s" : m[3] ? "tk-t" : m[4] ? "tk-k" : "tk-a";
      out += `<span class="${cls}">${esc(m[0])}</span>`; last = re.lastIndex;
    }
    return out + esc(code.slice(last));
  }

  // ================================================================ FIGMA EXPORT (DOM → editable SVG layers)
  function parseColor(s) {
    if (!s || s === "transparent" || s === "none") return null;
    let m = s.match(/^rgba?\(([^)]+)\)/);
    let r, g, b, a = 1;
    if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat); [r, g, b] = p; if (p[3] !== undefined) a = p[3]; }
    else if ((m = s.match(/^color\(srgb ([^)]+)\)/))) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(parseFloat); r = p[0] * 255; g = p[1] * 255; b = p[2] * 255; if (p[3] !== undefined) a = p[3]; }
    else if (s[0] === "#") { const h = s.length === 4 ? s.slice(1).split("").map((c) => c + c).join("") : s.slice(1); r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16); if (h.length === 8) a = parseInt(h.slice(6, 8), 16) / 255; }
    else return null;
    if (a <= 0.001) return null;
    const hex = "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
    return { hex, a: +a.toFixed(3) };
  }
  const paint = (attr, c) => (c ? `${attr}="${c.hex}"${c.a < 1 ? ` ${attr}-opacity="${c.a}"` : ""}` : `${attr}="none"`);
  function splitTop(s) { const out = []; let d = 0, cur = ""; for (const ch of s) { if (ch === "(") d++; if (ch === ")") d--; if (ch === "," && !d) { out.push(cur.trim()); cur = ""; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; }
  function parseShadows(s) {
    if (!s || s === "none") return [];
    return splitTop(s).map((p) => { const col = (p.match(/(rgba?\([^)]*\)|color\([^)]*\)|#[0-9a-f]+)/i) || [])[0]; const nums = p.replace(col, "").match(/-?[\d.]+px/g)?.map(parseFloat) || []; return { color: parseColor(col), x: nums[0] || 0, y: nums[1] || 0, blur: nums[2] || 0, spread: nums[3] || 0, inset: /inset/.test(p) }; }).filter((s) => s.color);
  }
  function fontName(ff) { const f = ff.toLowerCase(); if (/mono|menlo|consolas/.test(f.split(",")[0])) return "SF Mono"; if (f.startsWith("ui-rounded") || f.includes("sf pro rounded")) return "SF Pro Rounded"; if (f.startsWith('"inter"') || f.startsWith("inter")) return "Inter"; return "SF Pro"; }
  function layerName(el) {
    if (el.getAttribute("aria-label")) return el.getAttribute("aria-label");
    const cl = [...el.classList].filter((x) => /^(un|ios)-/.test(x)).map((x) => x.replace(/^(un|ios)-/, ""));
    if (cl.length) { const base = cl.find((x) => !x.includes("--")) || cl[0].split("--")[0]; const mods = cl.filter((x) => x.includes("--")).map((x) => x.split("--")[1]); return (base.replace(/-/g, " ") + (mods.length ? " / " + mods.join(", ") : "")).trim(); }
    return el.tagName.toLowerCase();
  }
  function exportSVG(root) {
    const R = root.getBoundingClientRect();
    let minX = 0, minY = 0, maxX = R.width, maxY = R.height;
    const defs = [], used = {};
    let uid = 0;
    const id = (n) => { const b = kebab(n) || "layer"; used[b] = (used[b] || 0) + 1; return used[b] > 1 ? `${b}-${used[b]}` : b; };
    const num = (v) => +(+v).toFixed(2);

    function rectPath(x, y, w, h, rr) {
      const [tl, tr, br, bl] = rr.map((r) => Math.min(r, w / 2, h / 2));
      if (tl === tr && tr === br && br === bl) return { tag: "rect", attrs: `x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}"${tl ? ` rx="${num(tl)}"` : ""}` };
      return { tag: "path", attrs: `d="M${num(x + tl)} ${num(y)}H${num(x + w - tr)}${tr ? `A${tr} ${tr} 0 0 1 ${num(x + w)} ${num(y + tr)}` : ""}V${num(y + h - br)}${br ? `A${br} ${br} 0 0 1 ${num(x + w - br)} ${num(y + h)}` : ""}H${num(x + bl)}${bl ? `A${bl} ${bl} 0 0 1 ${num(x)} ${num(y + h - bl)}` : ""}V${num(y + tl)}${tl ? `A${tl} ${tl} 0 0 1 ${num(x + tl)} ${num(y)}` : ""}Z"` };
    }
    function gradientDef(bgImg) {
      const m = bgImg.match(/linear-gradient\((.*)\)$/); if (!m) return null;
      const parts = splitTop(m[1]); let angle = 180;
      if (/deg$/.test(parts[0])) angle = parseFloat(parts.shift()); else if (/^to /.test(parts[0])) { const d = parts.shift(); angle = { "to right": 90, "to left": 270, "to top": 0, "to bottom": 180 }[d] ?? 180; }
      const stops = parts.map((p, i) => { const col = (p.match(/(rgba?\([^)]*\)|color\([^)]*\)|#[0-9a-f]+)/i) || [])[0]; const pos = (p.match(/([\d.]+)%/) || [])[1]; return { c: parseColor(col), o: pos !== undefined ? pos / 100 : i / Math.max(1, parts.length - 1) }; }).filter((s) => s.c);
      if (!stops.length) return null;
      const rad = ((angle - 90) * Math.PI) / 180, gid = `g${++uid}`;
      const x1 = 0.5 - Math.cos(rad) / 2, y1 = 0.5 - Math.sin(rad) / 2, x2 = 0.5 + Math.cos(rad) / 2, y2 = 0.5 + Math.sin(rad) / 2;
      defs.push(`<linearGradient id="${gid}" x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}">${stops.map((s) => `<stop offset="${num(s.o)}" stop-color="${s.c.hex}"${s.c.a < 1 ? ` stop-opacity="${s.c.a}"` : ""}/>`).join("")}</linearGradient>`);
      return gid;
    }
    function textEl(str, x, y, cs, color) {
      const fs = parseFloat(cs.fontSize), ls = cs.letterSpacing === "normal" ? 0 : parseFloat(cs.letterSpacing);
      let t = str; if (cs.textTransform === "uppercase") t = t.toUpperCase();
      return `<text ${paint("fill", color)} font-family="${fontName(cs.fontFamily)}" font-size="${num(fs)}" font-weight="${cs.fontWeight}"${ls ? ` letter-spacing="${num(ls)}"` : ""}${cs.fontStyle === "italic" ? ' font-style="italic"' : ""} xml:space="preserve" x="${num(x)}" y="${num(y)}">${esc(t)}</text>`;
    }
    function texts(node, cs) {
      const content = node.textContent; if (!content.trim()) return "";
      const rg = document.createRange(); const out = []; const fs = parseFloat(cs.fontSize); const col = parseColor(cs.color);
      const words = [...content.matchAll(/\S+/g)];
      const lines = [];
      for (const w of words) {
        rg.setStart(node, w.index); rg.setEnd(node, w.index + w[0].length);
        const r = rg.getClientRects()[0]; if (!r || !r.width) continue;
        const L = lines.find((l) => Math.abs(l.top - r.top) < fs * 0.5);
        if (L) { L.words.push(w[0]); L.right = r.right; } else lines.push({ top: r.top, h: r.height, left: r.left, right: r.right, words: [w[0]] });
      }
      for (const L of lines) out.push(textEl(L.words.join(" "), L.left - R.left, L.top + L.h / 2 + fs * 0.357 - R.top, cs, col));
      return out.join("");
    }
    function svgClone(el, x, y, w, h, cs) {
      const clone = el.cloneNode(true);
      const orig = [el, ...el.querySelectorAll("*")], copy = [clone, ...clone.querySelectorAll("*")];
      orig.forEach((o, i) => {
        const c = copy[i]; const ocs = getComputedStyle(o);
        c.removeAttribute("class"); c.removeAttribute("style");
        if (i === 0) return;
        if (/^(path|circle|rect|ellipse|line|polyline|polygon)$/.test(o.localName)) {
          const f = ocs.fill === "none" ? null : parseColor(ocs.fill), s = ocs.stroke === "none" ? null : parseColor(ocs.stroke);
          c.setAttribute("fill", f ? f.hex : "none"); if (f && f.a < 1) c.setAttribute("fill-opacity", f.a);
          c.setAttribute("stroke", s ? s.hex : "none"); if (s && s.a < 1) c.setAttribute("stroke-opacity", s.a);
          if (s) { c.setAttribute("stroke-width", ocs.strokeWidth.replace("px", "")); }
        }
      });
      clone.setAttribute("x", num(x)); clone.setAttribute("y", num(y)); clone.setAttribute("width", num(w)); clone.setAttribute("height", num(h));
      ["fill", "stroke", "stroke-width", "aria-hidden", "role"].forEach((a) => clone.removeAttribute(a));
      clone.setAttribute("id", id(el.getAttribute("aria-label") || "icon"));
      const tr = cs.transform; let rot = "";
      if (tr && tr !== "none") { const m = tr.match(/matrix\(([^)]+)\)/); if (m) { const [a, b] = m[1].split(",").map(parseFloat); const deg = Math.round((Math.atan2(b, a) * 180) / Math.PI); if (deg) rot = ` transform="rotate(${deg} ${num(x + w / 2)} ${num(y + h / 2)})"`; } }
      clone.removeAttribute("xmlns");
      return rot ? `<g${rot}>${clone.outerHTML}</g>` : clone.outerHTML;
    }
    function walk(el) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return "";
      const r = el.getBoundingClientRect();
      const x = r.left - R.left, y = r.top - R.top, w = r.width, h = r.height;
      if (w > 0 && h > 0) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x + w); maxY = Math.max(maxY, y + h); }
      if (el instanceof SVGSVGElement) return w && h ? svgClone(el, x, y, w, h, cs) : "";
      let s = "";
      const rr = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map((v) => (v.endsWith("%") ? (parseFloat(v) / 100) * Math.min(w, h) : parseFloat(v) || 0));
      const shadows = parseShadows(cs.boxShadow);
      const outer = shadows.filter((sh) => !sh.inset && (sh.blur || sh.x || sh.y));
      const rings = shadows.filter((sh) => !sh.inset && !sh.blur && !sh.x && !sh.y && sh.spread > 0);
      const insetRings = shadows.filter((sh) => sh.inset && sh.spread > 0 && !sh.blur);
      const bg = parseColor(cs.backgroundColor);
      const grad = cs.backgroundImage && cs.backgroundImage !== "none" ? gradientDef(cs.backgroundImage) : null;
      let conic = null; if (!grad && /conic-gradient/.test(cs.backgroundImage)) conic = parseColor((cs.backgroundImage.match(/(rgba?\([^)]*\)|color\([^)]*\))/) || [])[0]);
      const bws = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map(parseFloat);
      const bcs = [cs.borderTopColor, cs.borderRightColor, cs.borderBottomColor, cs.borderLeftColor].map(parseColor);
      const styles = [cs.borderTopStyle, cs.borderRightStyle, cs.borderBottomStyle, cs.borderLeftStyle];
      const uniform = bws.every((b) => b === bws[0]) && bws[0] > 0 && bcs.every((c) => c && bcs[0] && c.hex === bcs[0].hex) && styles.every((st) => st !== "none");
      for (const ring of rings) { const sp = ring.spread; const p = rectPath(x - sp / 2, y - sp / 2, w + sp, h + sp, rr.map((v) => v + sp / 2)); s += `<${p.tag} ${p.attrs} fill="none" ${paint("stroke", ring.color)} stroke-width="${num(sp)}"/>`; }
      const fill = grad ? `fill="url(#${grad})"` : paint("fill", bg || conic);
      const hasFill = !!(bg || grad || conic);
      if (hasFill || outer.length) {
        let filt = "";
        if (outer.length) { const sh = outer[0], fid = `s${++uid}`; defs.push(`<filter id="${fid}" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="${num(sh.x)}" dy="${num(sh.y)}" stdDeviation="${num(sh.blur / 2)}" flood-color="${sh.color.hex}" flood-opacity="${sh.color.a}"/></filter>`); filt = ` filter="url(#${fid})"`; }
        const p = rectPath(x, y, w, h, rr);
        s += `<${p.tag} ${p.attrs} ${hasFill ? fill : 'fill="#FFFFFF" fill-opacity="0.001"'}${filt}/>`;
      }
      if (uniform) { const b = bws[0]; const p = rectPath(x + b / 2, y + b / 2, w - b, h - b, rr.map((v) => Math.max(0, v - b / 2))); s += `<${p.tag} ${p.attrs} fill="none" ${paint("stroke", bcs[0])} stroke-width="${num(b)}"/>`; }
      else bws.forEach((b, i) => { if (b > 0 && bcs[i] && styles[i] !== "none") { const [bx, by, bw, bh] = [[x, y, w, b], [x + w - b, y, b, h], [x, y + h - b, w, b], [x, y, b, h]][i]; s += `<rect x="${num(bx)}" y="${num(by)}" width="${num(bw)}" height="${num(bh)}" ${paint("fill", bcs[i])}/>`; } });
      for (const ring of insetRings) { const sp = ring.spread; const p = rectPath(x + sp / 2, y + sp / 2, w - sp, h - sp, rr.map((v) => Math.max(0, v - sp / 2))); s += `<${p.tag} ${p.attrs} fill="none" ${paint("stroke", ring.color)} stroke-width="${num(sp)}"/>`; }

      let kids = "";
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !/checkbox|radio|range|hidden/.test(el.type)) {
        let str = el.tagName === "SELECT" ? el.options[el.selectedIndex]?.text || "" : el.value; let col = parseColor(cs.color);
        if (!str && el.placeholder) { str = el.placeholder; col = col ? { ...col, a: +(col.a * 0.55).toFixed(2) } : null; }
        if (el.type === "password" && el.value) str = "•".repeat(el.value.length);
        if (str) { const fs = parseFloat(cs.fontSize); kids += textEl(str.split("\n")[0], x + parseFloat(cs.paddingLeft), el.tagName === "TEXTAREA" ? y + parseFloat(cs.paddingTop) + fs : y + h / 2 + fs * 0.357, cs, col); }
      } else {
        for (const c of el.childNodes) { if (c.nodeType === 3) kids += texts(c, cs); else if (c.nodeType === 1) kids += walk(c); }
      }
      if ((cs.overflow === "hidden" || cs.overflow === "clip" || cs.overflowX === "hidden") && kids && el !== root) {
        const cid = `c${++uid}`; const p = rectPath(x, y, w, h, rr); defs.push(`<clipPath id="${cid}"><${p.tag} ${p.attrs}/></clipPath>`); kids = `<g clip-path="url(#${cid})">${kids}</g>`;
      }
      const body = s + kids; if (!body) return "";
      const op = +cs.opacity < 1 ? ` opacity="${cs.opacity}"` : "";
      return `<g id="${id(layerName(el))}"${op}>${body}</g>`;
    }
    let content = ""; for (const c of root.childNodes) { if (c.nodeType === 1) content += walk(c); else if (c.nodeType === 3) content += texts(c, getComputedStyle(root)); }
    const W = Math.ceil(maxX - minX), H = Math.ceil(maxY - minY);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${num(minX)} ${num(minY)} ${W} ${H}" fill="none"><defs>${defs.join("")}</defs>${content}</svg>`;
  }
  window.SutraExportSVG = exportSVG;

  // ================================================================ RENDERING HELPERS
  // Components added from the Easy UI, PaceUI and Skiper UI gap review link to the pattern they're modelled on.
  const srcLabel = (u, p) => /easyui\.site/.test(u) ? "Pattern reference: Easy UI" : /paceui\.com/.test(u) ? "Pattern reference: PaceUI" : /skiper-ui\.com/.test(u) ? "Pattern reference: Skiper UI" : `Guidance: ${p.basis}`;
  const findComp = (pk, id) => P[pk].reg.find((c) => c.id === id);
  const STORE = new Map();
  let exampleSeq = 0;
  function stageHTML(p, comp, ex, opts = {}) {
    const key = `ex${++exampleSeq}`; STORE.set(key, { p, comp, ex });
    return `<div class="stage" data-view="preview" data-key="${key}">
      <div class="stage-bar"><div class="tabs" role="tablist">${["Preview", "React", "Angular", "HTML", "CSS"].map((t, i) => `<button role="tab" data-view="${t.toLowerCase()}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${t}</button>`).join("")}</div>
      <div class="stage-actions"><button class="act" data-act="reset" title="Reset example" aria-label="Reset example">${I("refresh", 16)}</button><button class="act" data-act="figma" title="Copy as editable layers, then paste in Figma">${I("figma", 16)}<span>Copy to Figma</span></button><button class="act" data-act="svg" title="Download SVG">${I("download", 16)}</button><button class="act act--primary" data-act="code">${I("copy", 15)}<span>Copy code</span></button></div></div>
      <div class="canvas ${p.canvas}${ex.wide || opts.wide ? " canvas--wide" : ""}"><div class="export-root ${p.root}">${ex.html}</div></div>
      <div class="code"><pre><code></code></pre></div></div>`;
  }
  function codeFor(st, view) { const { p, comp, ex } = st; return view === "react" ? genReact(p, comp, ex) : view === "angular" ? genAngular(p, comp, ex) : view === "html" ? genHTML(p, ex) : genCSS(p, ex); }

  const TPL = (pk) => (window.TEMPLATES && window.TEMPLATES[pk]) || [];
  const tplCard = (pk, t) => `<div class="card">${thumb(P[pk], t.examples[0])}<div class="card-body"><b><a class="card-link" href="#/${pk}/templates/${t.id}">${t.name}</a></b><small>${t.examples.length > 1 ? t.examples.length + " screens · " : ""}${t.summary.split(".")[0]}.</small></div></div>`;
  // ---------------------------------------------------------------- sidebar
  function sidebar(pk, current) {
    if (pk === "start") {
      return `<div class="side-group"><div class="side-sub">Get started</div>${START.map(([id, l]) => `<a class="side-link" href="#/start/${id}"${current === id ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</div>
        <div class="side-group"><div class="side-sub">Platforms</div><a class="side-link" href="#/web">${I("apps", 16)}Web</a><a class="side-link" href="#/ios">${I("phone", 16)}Mobile (iOS)</a></div>`;
    }
    const p = P[pk];
    const cats = [...new Set(p.reg.map((c) => c.category))];
    const link = (href, label, cur, icon = "") => `<a class="side-link" href="${href}"${cur ? ' aria-current="page"' : ""}>${icon}${label}</a>`;
    return `<nav class="platform-switch" aria-label="Platform"><a href="#/web" aria-current="${pk === "web"}">Web</a><a href="#/ios" aria-current="${pk === "ios"}">Mobile</a></nav>
      ${link(`#/${pk}`, "Overview", current === "overview", I("home", 16))}${link(`#/${pk}/components`, "All components", current === "components", I("component", 16))}
      <details class="side-group" open><summary>Foundations ${I("chevron-right", 14)}</summary>${FOUNDATIONS.map(([id, l]) => link(`#/${pk}/foundations/${id}`, l, current === "f:" + id)).join("")}</details>
      <details class="side-group" open><summary>Patterns ${I("chevron-right", 14)}</summary>${window.PATTERNS[pk].map((pt) => link(`#/${pk}/patterns/${pt.id}`, pt.name, current === "p:" + pt.id)).join("")}</details>
      ${TPL(pk).length ? `<details class="side-group" open><summary>Templates ${I("chevron-right", 14)}</summary>${link(`#/${pk}/templates`, "All templates", current === "templates")}${TPL(pk).map((t) => link(`#/${pk}/templates/${t.id}`, t.name, current === "t:" + t.id)).join("")}</details>` : ""}
      <details class="side-group" open><summary>Components ${I("chevron-right", 14)}</summary>${cats.map((cat) => `<div class="side-sub">${cat}</div>${p.reg.filter((c) => c.category === cat).map((c) => link(`#/${pk}/components/${c.id}`, c.name, current === "c:" + c.id)).join("")}`).join("")}</details>`;
  }

  // Previews are decorative: strip links, ids and forms so they never take focus or duplicate ids.
  const thumbSafe = (html) => html.replace(/\s(id|aria-labelledby|href)="[^"]*"/g, "").replace(/<a(\s|>)/g, "<span$1").replace(/<\/a>/g, "</span>").replace(/<form(\s|>)/g, "<div$1").replace(/<\/form>/g, "</div>");
  // Thumbnails render at a design width, then fitThumbs() scales each to its card (tall ones crop from the top).
  function thumb(p, ex) {
    const phone = ex.html.includes("ios-device");
    const w = phone ? "" : ex.wide ? "width:880px;" : "max-width:520px;";
    return `<div class="card-thumb ${p.thumb}" aria-hidden="true" inert><div class="${p.root}" style="${w}">${thumbSafe(ex.html)}</div></div>`;
  }
  function fitThumbs() {
    $$(".card-thumb > div").forEach((el) => {
      const box = el.parentElement;
      if (el.offsetWidth < 40) el.style.width = "360px";
      const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
      const aw = box.clientWidth - 40, ah = box.clientHeight - 32;
      const s = Math.max(0.12, Math.min(0.85, aw / w, (ah / h) * 1.35));
      el.style.setProperty("--s", s.toFixed(3));
      box.classList.toggle("card-thumb--crop", h * s > ah);
    });
  }
  let fitRAF = 0; window.addEventListener("resize", () => { cancelAnimationFrame(fitRAF); fitRAF = requestAnimationFrame(fitThumbs); });

  // ================================================================ PAGES
  function pageHome() {
    const phoneHTML = P.ios.reg.find((c) => c.id === "lists").examples[0].html;
    const dash = window.PATTERNS.web.find((x) => x.id === "dashboard").examples[0].html;
    const comps = (pk) => P[pk].reg.slice(0, 8).map((c) => `<div class="card">${thumb(P[pk], c.examples[0])}<div class="card-body"><b><a class="card-link" href="#/${pk}/components/${c.id}">${c.name}</a></b><small>${c.category}</small></div></div>`).join("");
    const sample = `import "${PKG}/dist/sutra-web.css";\n\nexport function SaveBar() {\n  return (\n    <div className="un-root un-btn-group">\n      <button className="un-btn un-btn--default">Cancel</button>\n      <button className="un-btn un-btn--primary">Save changes</button>\n    </div>\n  );\n}`;
    return `<section class="hero">
      <div class="hero-in">
        <h1 class="hero-title">One design system for web apps and iPhone.</h1>
        <div class="hero-side">
          <p>${counts.web + counts.ios} components with live examples in light and dark. Copy any of them as React, Angular, HTML or editable Figma layers.</p>
          <div class="hero-ctas"><a class="pill" href="#/web/components">Browse web components</a><a class="pill pill--ghost" href="#/ios/components">Browse iOS components</a></div>
        </div>
      </div>
      <div class="showcase" aria-label="Sutra web dashboard and iPhone list examples"><div class="showcase-web"><div class="browserbar"><i></i><i></i><i></i><span>your-app.example/dashboard</span></div><div class="scaled un-root">${dash}</div></div><div class="showcase-phone ios-root">${phoneHTML}</div></div></section>
      <section class="section"><div class="section-head"><div><h2>Built on two proven foundations.</h2><p>Web uses Atlassian's semantic token structure (464 colour tokens, light and dark) on a quiet neutral palette, Inter Medium headings and soft 10–20px corners. Mobile uses Apple's Dynamic Type, system colours, materials and 44pt targets.</p></div></div>
        <div class="feature-grid">${FOUNDATIONS.slice(0, 6).map(([id, l, ic]) => `<a class="feature" href="#/web/foundations/${id}">${I(ic, 28)}<b>${l}</b><small>${{ color: "Semantic tokens with light and dark values on both platforms.", typography: "Inter with medium-weight headings on web; Apple's 11 Dynamic Type styles.", spacing: "8px base on web, 4pt grid with 16pt margins on iOS.", radius: "From 4px checkboxes to 38pt sheets.", elevation: "Surfaces and shadows on web; Liquid Glass materials on iOS.", motion: "Durations, easings and spring curves." }[id]}</small></a>`).join("")}</div></section>
      <section class="section"><div class="section-head"><div><h2>Every component, three ways.</h2><p>Open any example and switch between the preview, React, Angular, HTML and the exact CSS it uses. Or copy it straight into Figma as editable layers.</p></div></div>
        <div class="three"><div class="feature">${I("code", 28)}<b>React</b><small>JSX with className and defaultValue, ready to paste into a component.</small></div><div class="feature">${I("layers", 28)}<b>Angular</b><small>A standalone component with the template and selector filled in.</small></div><div class="feature">${I("figma", 28)}<b>Figma</b><small>Copy, then press ⌘V in Figma. You get vector layers and real text layers, named after the parts.</small></div></div>
        <pre class="code-card" style="margin-top:16px"><code>${highlight(sample)}</code></pre></section>
      <section class="section"><div class="section-head"><div><h2>Web components</h2><p>Based on the Atlassian Design System.</p></div><a href="#/web/components">See all ${counts.web} ${I("chevron-right", 14)}</a></div><div class="cards">${comps("web")}</div></section>
      <section class="section"><div class="section-head"><div><h2>Mobile components</h2><p>Based on Apple's Human Interface Guidelines for iOS.</p></div><a href="#/ios/components">See all ${counts.ios} ${I("chevron-right", 14)}</a></div><div class="cards">${comps("ios")}</div></section>
      <section class="section cta"><h2>Start building.</h2><p>Install the package, import one stylesheet, then copy any example as React, Angular or HTML.</p>
        <div class="cta-code"><code>npm install github:kushagraathale/designsystem</code><button class="act" data-copy="npm install github:kushagraathale/designsystem" aria-label="Copy install command">${I("copy", 15)}</button></div>
        <div class="hero-ctas"><a class="pill" href="#/start/installation">Installation guide</a><a class="pill pill--ghost" href="#/start/figma">Figma workflow</a><a class="pill pill--ghost" href="#/start/tokens">Design tokens</a></div></section>`;
  }

  function pageOverview(pk) {
    const p = P[pk];
    return `<div class="doc"><div class="eyebrow"><span class="chip ${p.chip}">${p.long}</span></div><h1>${pk === "web" ? "Sutra for the web" : "Sutra for iPhone"}</h1>
      <p class="lede">${pk === "web" ? "For dashboards and data-heavy products. The token structure comes from the Atlassian Design System; the look is Sutra's own: neutral greys, a single blue accent, Inter Medium headings, 10–20px corners and hairline borders instead of heavy shadows." : "For native-feeling iPhone apps. Foundations come from Apple's Human Interface Guidelines: system colours that adapt to dark mode, Dynamic Type, materials, 44pt touch targets and capsule controls."}</p>
      <div class="meta-row"><a href="${p.basisUrl}" target="_blank" rel="noopener">Source: ${p.basis} ${I("external", 12)}</a><span>${p.reg.length} components</span><span>${window.PATTERNS[pk].length} patterns</span>${TPL(pk).length ? `<span>${TPL(pk).length} templates</span>` : ""}</div>
      <h2>Foundations</h2><div class="feature-grid">${FOUNDATIONS.map(([id, l, ic]) => `<a class="feature" href="#/${pk}/foundations/${id}">${I(ic, 26)}<b>${l}</b></a>`).join("")}</div>
      <h2>Patterns</h2><div class="cards">${window.PATTERNS[pk].map((pt) => `<div class="card">${thumb(p, pt.examples[0])}<div class="card-body"><b><a class="card-link" href="#/${pk}/patterns/${pt.id}">${pt.name}</a></b><small>${pt.summary.split(".")[0]}.</small></div></div>`).join("")}</div>
      ${TPL(pk).length ? `<h2>Templates</h2><div class="cards">${TPL(pk).map((t) => tplCard(pk, t)).join("")}</div>` : ""}
      <h2>Components</h2>${componentGrid(pk)}</div>`;
  }
  function componentGrid(pk) {
    const p = P[pk]; const cats = [...new Set(p.reg.map((c) => c.category))];
    return `<h2 class="sr-only">Components by category</h2>` + cats.map((cat) => `<h3>${cat}</h3><div class="cards">${p.reg.filter((c) => c.category === cat).map((c) => `<div class="card">${thumb(p, c.examples[0])}<div class="card-body"><b><a class="card-link" href="#/${pk}/components/${c.id}">${c.name}</a></b><small>${c.summary.split(".")[0]}.</small></div></div>`).join("")}</div>`).join("");
  }
  const pageComponents = (pk) => `<div class="doc"><div class="eyebrow"><span class="chip ${P[pk].chip}">${P[pk].long}</span></div><h1>Components</h1><p class="lede">${P[pk].reg.length} components based on the ${P[pk].basis}. Each one has live examples, code for React and Angular, and a Copy to Figma button.</p>${componentGrid(pk)}</div>`;

  function pageComponent(pk, id) {
    const p = P[pk], c = findComp(pk, id); if (!c) return notFound();
    const i = p.reg.indexOf(c), prev = p.reg[i - 1], next = p.reg[i + 1];
    return `<div class="doc"><div class="eyebrow"><span class="chip ${p.chip}">${p.long}</span>${c.category}</div><h1>${c.name}</h1><p class="lede">${c.summary}</p>
      <div class="meta-row"><a href="${c.source}" target="_blank" rel="noopener">${srcLabel(c.source, p)} ${I("external", 12)}</a><span>${c.examples.length} example${c.examples.length > 1 ? "s" : ""}</span></div>
      <nav class="jump" aria-label="On this page">${c.examples.map((ex) => `<button data-jump="ex-${kebab(ex.title)}">${ex.title}</button>`).join("")}<button data-jump="specs">Specifications</button><button data-jump="best-practices">Best practices</button><button data-jump="accessibility">Accessibility</button></nav>
      <h2 class="sr-only">Examples</h2>
      ${c.examples.map((ex) => `<section class="example" id="ex-${kebab(ex.title)}"><h3>${ex.title}</h3>${ex.desc ? `<p>${ex.desc}</p>` : ""}${stageHTML(p, c, ex)}</section>`).join("")}
      <h2 id="specs">Specifications</h2><table class="specs"><tbody>${c.specs.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</tbody></table>
      <h2 id="best-practices">Best practices</h2><div class="dodont"><div class="dd dd--do"><h3>${I("success", 18)}Do</h3><ul>${c.dos.map((d) => `<li>${d}</li>`).join("")}</ul></div><div class="dd dd--dont"><h3>${I("error", 18)}Don’t</h3><ul>${c.donts.map((d) => `<li>${d}</li>`).join("")}</ul></div></div>
      <h2 id="accessibility">Accessibility</h2><ul class="a11y">${c.a11y.map((d) => `<li>${d}</li>`).join("")}</ul>
      <div class="pager">${prev ? `<a href="#/${pk}/components/${prev.id}"><small>Previous</small>${prev.name}</a>` : "<span></span>"}${next ? `<a href="#/${pk}/components/${next.id}"><small>Next</small>${next.name}</a>` : ""}</div></div>`;
  }

  const pageTemplates = (pk) => `<div class="doc"><div class="eyebrow"><span class="chip ${P[pk].chip}">${P[pk].long}</span></div><h1>Templates</h1><p class="lede">${TPL(pk).length} full screens built only from Sutra components: dashboards, AI chat, settings and generative UI. Copy a whole screen as React, Angular, HTML or Figma layers, then swap in your data.</p><div class="cards">${TPL(pk).map((t) => tplCard(pk, t)).join("")}</div></div>`;
  function pageTemplate(pk, id) {
    const p = P[pk], list = TPL(pk), t = list.find((x) => x.id === id); if (!t) return notFound();
    const i = list.indexOf(t), prev = list[i - 1], next = list[i + 1];
    const uses = (t.uses || []).map((u) => findComp(pk, u)).filter(Boolean);
    return `<div class="doc doc--wide"><div class="eyebrow"><span class="chip ${p.chip}">${p.long}</span>Template</div><h1>${t.name}</h1><p class="lede">${t.summary}</p>
      <div class="meta-row"><span>${t.examples.length} screen${t.examples.length > 1 ? "s" : ""}</span><span>All names and data are fictional</span></div>
      ${uses.length ? `<p class="uses"><b>Built with</b> ${uses.map((c) => `<a href="#/${pk}/components/${c.id}">${c.name}</a>`).join("")}</p>` : ""}
      ${t.examples.length > 1 ? `<nav class="jump" aria-label="On this page">${t.examples.map((ex) => `<button data-jump="ex-${kebab(ex.title)}">${ex.title}</button>`).join("")}</nav>` : ""}
      <h2 class="sr-only">Screens</h2>
      ${t.examples.map((ex) => `<section class="example" id="ex-${kebab(ex.title)}"><h3>${ex.title}</h3>${ex.desc ? `<p>${ex.desc}</p>` : ""}${stageHTML(p, { id: t.id + "-" + kebab(ex.title), name: t.name + " " + ex.title }, ex, { wide: true })}</section>`).join("")}
      <div class="pager">${prev ? `<a href="#/${pk}/templates/${prev.id}"><small>Previous</small>${prev.name}</a>` : "<span></span>"}${next ? `<a href="#/${pk}/templates/${next.id}"><small>Next</small>${next.name}</a>` : ""}</div></div>`;
  }

  function pagePattern(pk, id) {
    const p = P[pk], pt = window.PATTERNS[pk].find((x) => x.id === id); if (!pt) return notFound();
    const list = window.PATTERNS[pk], i = list.indexOf(pt), prev = list[i - 1], next = list[i + 1];
    return `<div class="doc"><div class="eyebrow"><span class="chip ${p.chip}">${p.long}</span>Pattern</div><h1>${pt.name}</h1><p class="lede">${pt.summary}</p>
      <div class="meta-row"><a href="${pt.source}" target="_blank" rel="noopener">Guidance: ${p.basis} ${I("external", 12)}</a></div>
      <h2>Best practices</h2><table class="specs"><tbody>${pt.guidance.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</tbody></table>
      <h2>Examples</h2>
      ${pt.examples.map((ex) => `<section class="example" id="ex-${kebab(ex.title)}"><h3>${ex.title}</h3>${ex.desc ? `<p>${ex.desc}</p>` : ""}${stageHTML(p, { id: pt.id, name: pt.name + " pattern" }, ex)}</section>`).join("")}
      <div class="pager">${prev ? `<a href="#/${pk}/patterns/${prev.id}"><small>Previous</small>${prev.name}</a>` : "<span></span>"}${next ? `<a href="#/${pk}/patterns/${next.id}"><small>Next</small>${next.name}</a>` : ""}</div></div>`;
  }

  // ---------------------------------------------------------------- foundations
  function webColorGroup(name) {
    const n = name.replace("--ds-", "");
    if (n.startsWith("chart")) return "Chart"; if (/^background-accent|^text-accent|^icon-accent|^border-accent/.test(n)) return "Accent";
    if (/^text|^link/.test(n)) return "Text"; if (n.startsWith("icon")) return "Icon"; if (n.startsWith("border")) return "Border";
    if (n.startsWith("surface") || n.startsWith("elevation")) return "Surface"; if (n.startsWith("background")) return "Background";
    if (n.startsWith("interaction")) return "Interaction"; return "Utility";
  }
  const swatch = (name, light, dark, desc, copy) => `<button class="swatch" data-copy="${esc(copy)}" title="Copy ${esc(copy)}"><div class="swatch-chip"><span style="position:relative"><i style="inset:0;background:${light}"></i></span><span style="position:relative"><i style="inset:0;background:${dark || light}"></i></span></div><div class="swatch-meta"><b>${name}</b><small>${light}${dark && dark !== light ? " · " + dark : ""}</small>${desc ? `<p>${desc}</p>` : ""}</div></button>`;

  function foundation(pk, id) {
    const p = P[pk], f = FOUNDATIONS.find((x) => x[0] === id); if (!f) return notFound();
    const head = (lede) => `<div class="eyebrow"><span class="chip ${p.chip}">${p.long}</span>Foundations</div><h1>${f[1]}</h1><p class="lede">${lede}</p><div class="meta-row"><a href="${pk === "web" ? `https://atlassian.design/foundations/${id === "elevation" ? "elevation" : id === "iconography" ? "iconography" : id}` : `https://developer.apple.com/design/human-interface-guidelines/${{ color: "color", typography: "typography", spacing: "layout", radius: "layout", elevation: "materials", motion: "motion", iconography: "icons", layout: "layout", accessibility: "accessibility" }[id]}`}" target="_blank" rel="noopener">Guidance: ${p.basis} ${I("external", 12)}</a></div>`;
    let body = "";
    if (id === "color") {
      if (pk === "web") {
        const groups = {}; T.web.colors.forEach((c) => (groups[webColorGroup(c[0])] ||= []).push(c));
        const order = ["Text", "Icon", "Border", "Background", "Surface", "Accent", "Chart", "Interaction", "Utility"];
        body = head(`${T.web.colors.length} semantic colour tokens, each with a light and dark value. Name a colour by its job (text, border, background) and its meaning (brand, danger, success), never by its hue.`) +
          `<div class="callout"><b>How tokens are named.</b> <code>color.background.danger.bold.hovered</code> reads as property → role → emphasis → state. Status roles (success, warning, danger, information, discovery) carry meaning; accent colours never do.</div>
          <div class="toolbar"><input class="input" id="tok-filter" placeholder="Filter ${T.web.colors.length} tokens, e.g. danger"><span class="muted" style="font-size:14px">Click a swatch to copy its CSS variable. Left half light, right half dark.</span></div>
          <div id="tok-groups">${order.filter((g) => groups[g]).map((g) => `<h2 data-g>${g} <span class="muted" style="font-size:17px;font-weight:500">${groups[g].length}</span></h2><div class="swatches">${groups[g].map(([n, l, d, de]) => swatch(n.replace("--ds-", ""), l, d, de, `var(${n})`)).join("")}</div>`).join("")}</div>`;
      } else {
        const groups = {}; T.ios.colors.forEach((c) => (groups[c[4]] ||= []).push(c));
        body = head("iOS colours are semantic and dynamic: each one has a light and dark value (and increased-contrast variants on device). Use system colours so your app adapts automatically.") +
          `<div class="callout"><b>In SwiftUI and UIKit</b> these map to <code>Color(.systemBlue)</code>, <code>Color(.label)</code>, <code>Color(.secondarySystemGroupedBackground)</code> and so on. On the web, use <code>var(--ios-blue)</code>.</div>` +
          Object.entries(groups).map(([g, list]) => `<h2>${g}</h2><div class="swatches">${list.map(([t, n, l, d, , u]) => swatch(n, l, d, u + ` · --ios-${t}`, `var(--ios-${t})`)).join("")}</div>`).join("");
      }
    } else if (id === "typography") {
      if (pk === "web") body = head("Inter throughout. Large headings and numbers use Medium (500) with tight tracking (−0.02em); small headings use Semibold (600) so they hold up at 12–14px. Body text is Regular at 12, 14 and 16px.") +
        T.web.type.map(([n, v]) => `<div class="type-row"><div><b>${n.replace("--ds-font-", "").replace(/-/g, " ")}</b><br><small>${n}</small></div><div class="type-sample" style="font:var(${n});color:var(--text)">Ship faster with a shared system</div><small>${(v.match(/(\d+)\s+([\d.]+rem)\/([\d.]+rem)/) || []).slice(1).map((x, i) => (i ? parseFloat(x) * 16 + "px" : "wt " + x)).join(" · ")}</small></div>`).join("");
      else body = head("Eleven Dynamic Type styles at the default Large size. People can change text size in Settings, so layouts must grow with it. San Francisco is the system font: SF Pro for text, SF Pro Rounded for numbers in widgets.") +
        `<div class="callout"><b>SwiftUI:</b> <code>.font(.largeTitle)</code>, <code>.font(.body)</code>… scale automatically. <b>CSS:</b> <code>font: var(--ios-font-body)</code> plus <code>letter-spacing: var(--ios-tracking-body)</code>.</div>` +
        T.ios.type.map(([t, n, s, l, w, ew, tr]) => `<div class="type-row"><div><b>${n}</b><br><small>--ios-font-${t}</small></div><div class="type-sample ios-root" style="font:var(--ios-font-${t});letter-spacing:${tr}px;color:var(--text)">The quick brown fox</div><small>${s}/${l} pt · ${w === 400 ? "Regular" : "Semibold"} · ${tr > 0 ? "+" : ""}${tr}</small></div>`).join("");
    } else if (id === "spacing") {
      const rows = pk === "web" ? T.web.spacing.map(([n, v]) => [n, parseFloat(v) * 16]) : T.ios.space.map(([k, v]) => [`--ios-space-${k}`, v]);
      body = head(pk === "web" ? "A 4px grid (2, 4, 6, 8, 12, 16, 20, 24, 32…). Controls are 32px tall with 12px side padding; cards use 16px padding and 16px gaps. Use space tokens for every gap and padding." : "A 4pt grid. Screen margins are 16pt in compact width and 20pt in regular width. Interactive elements need a 44 × 44pt hit area even when they look smaller.") +
        rows.map(([n, v]) => `<div class="scale-row"><code class="tokname">${n}</code><span>${v}px</span><div class="scale-bar" style="width:${Math.min(v * 4, 640)}px;${v ? "" : "background:var(--line2);width:2px"}"></div></div>`).join("");
    } else if (id === "radius") {
      const rows = pk === "web" ? T.web.radius.filter(([n]) => n.includes("radius")).map(([n, v]) => [n, v.endsWith("%") ? v : parseFloat(v) * 16 + "px"]) : T.ios.radius.map(([k, v]) => [`--ios-radius-${k}`, v + "px"]);
      const uses = pk === "web" ? { xsmall: "Checkboxes, small chips", small: "Lozenges, tags, badges", medium: "Buttons, inputs, nav items", large: "Cards, menus, flags", xlarge: "Modals, panels", xxlarge: "Large containers", full: "Avatars, pills, search", tile: "Tiles" } : { xs: "Small chips", sm: "Icon tiles, compact chips", md: "Text fields", lg: "Small cards", xl: "Media", "2xl": "Menus, popovers", "3xl": "Grouped lists, widgets", sheet: "Sheets", full: "Buttons, search, tab bar" };
      body = head(pk === "web" ? "Corner radius scales with component size: small radii for small controls, larger for containers that sit above the page." : "iOS uses continuous (squircle) corners that grow with the container. Concentric corners keep nested shapes looking balanced: inner radius = outer radius − padding.") +
        `<div class="radius-grid">${rows.map(([n, v]) => `<div class="radius-item"><div style="border-radius:${v === "999px" || parseFloat(v) > 600 ? "999px" : v}"></div><b>${n.replace(/^--(ds|ios)-radius-/, "")} · ${parseFloat(v) > 600 ? "full" : v}</b>${uses[n.replace(/^--(ds|ios)-radius-/, "")] || ""}</div>`).join("")}</div>`;
    } else if (id === "elevation") {
      if (pk === "web") body = head("Elevation is mostly flat. Cards sit on the page with a 1px hairline and a barely-there shadow; only menus, popups and dialogs get a real shadow. Sunken grey (#f7f7f7) groups content behind white cards.") +
        `<div class="elev-grid un-root" style="background:var(--ds-surface-sunken)">${[["Sunken", "--ds-surface-sunken", "none"], ["Default", "--ds-surface", "inset 0 0 0 1px var(--ds-border)"], ["Raised", "--ds-surface-raised", "var(--ds-shadow-raised)"], ["Overlay", "--ds-surface-overlay", "var(--ds-shadow-overlay)"]].map(([l, s, sh]) => `<div class="elev-item" style="background:var(${s});box-shadow:${sh};color:var(--ds-text)"><b>${l}</b><span style="color:var(--ds-text-subtle)">${s}</span></div>`).join("")}</div>
        <h2>Shadows</h2><table class="specs"><tbody>${T.web.shadows.map(([n, l, d, de]) => `<tr><th><code>${n}</code></th><td>${de}<br><small style="font-family:var(--mono);font-size:12px">${l}</small></td></tr>`).join("")}</tbody></table>`;
      else body = head("Materials blur and tint what's behind them, so content keeps its context. Liquid Glass controls float above content; thicker materials sit behind text that must stay legible.") +
        `<div class="elev-grid ios-root ios-wallpaper" style="position:relative">${[["Ultra thin", "ultrathin"], ["Thin", "thin"], ["Regular", "regular"], ["Thick", "thick"]].map(([l, k]) => `<div class="elev-item" style="background:var(--ios-glass);backdrop-filter:var(--ios-material-${k});-webkit-backdrop-filter:var(--ios-material-${k});box-shadow:inset 0 0 0 .5px var(--ios-glass-edge), var(--ios-glass-shadow);color:var(--ios-label)"><b>${l}</b><span>--ios-material-${k}</span></div>`).join("")}</div>
        <div class="callout"><b>SwiftUI:</b> <code>.background(.ultraThinMaterial)</code> … <code>.thickMaterial</code>, and <code>.glassEffect()</code> for Liquid Glass controls. On the web Sutra approximates them with <code>backdrop-filter</code>.</div>`;
    } else if (id === "motion") {
      const rows = pk === "web" ? T.web.motion : T.ios.motion.map(([k, v]) => [`--ios-${k}`, v]);
      body = head(pk === "web" ? "Motion is quick and practical: short durations for small changes, longer ones for large surfaces, and easings that start fast and settle." : "iOS motion is physical: springs that respond to the gesture's velocity. Keep it brief, purposeful and respect Reduce Motion.") +
        `<p><button class="pill" id="play-motion" style="height:38px;font-size:15px">${I("play", 16)}Play all</button></p>` +
        rows.map(([n, v]) => { const isDur = /duration/.test(n); return `<div class="motion-row"><code class="tokname">${n}</code><div class="motion-track" data-ease="${isDur ? "cubic-bezier(.2,0,0,1)" : v}" data-dur="${isDur ? v : "800ms"}"><span class="motion-dot"></span></div><small style="font-family:var(--mono);font-size:12px;color:var(--text2)">${v.length > 22 ? v.slice(0, 22) + "…" : v}</small></div>`; }).join("");
    } else if (id === "iconography") {
      body = head("Sutra ships its own outline icon set, drawn on a 24px grid with a 1.75px stroke. Apple's SF Symbols and Atlassian's icons have their own licences, so they aren't redistributed; on iOS, use SF Symbols in native code.") +
        `<div class="toolbar"><input class="input" id="icon-filter" placeholder="Filter ${Object.keys(window.ICONS).length} icons"><span class="muted" style="font-size:14px">Click to copy the SVG. It pastes into Figma as a vector.</span></div><div class="icon-grid" id="icon-grid">${Object.keys(window.ICONS).map((n) => `<button class="icon-cell" data-icon="${n}">${I(n, 24)}${n}</button>`).join("")}</div>`;
    } else if (id === "layout") {
      body = pk === "web" ? head("Layouts use a 12-column grid with 16px gutters across six breakpoints. Side navigation is inline from 1024px and becomes a drawer below.") +
        `<table class="specs"><tbody>${[["xs", "320px", "1 column, drawer navigation"], ["sm", "480px", "1 column"], ["md", "768px", "2 columns for cards"], ["lg", "1024px", "Side navigation inline, 3–4 card columns"], ["xl", "1440px", "Max content width for reading"], ["xxl", "1768px", "Wide dashboards"]].map(([a, b, c]) => `<tr><th>${a} · ${b}</th><td>${c}</td></tr>`).join("")}</tbody></table>${stageHTML(P.web, findComp("web", "grid"), findComp("web", "grid").examples[0])}`
        : head("Respect safe areas, keep 16pt side margins and let content flow under bars. Design for the smallest phone first, then let layouts stretch.") +
        `<table class="specs"><tbody>${[["Screen margins", "16pt compact width · 20pt regular width"], ["Status bar + safe area", "54–59pt top on Face ID phones"], ["Home indicator", "34pt bottom safe area"], ["Navigation bar", "44pt, plus 52pt for a large title"], ["Tab bar", "Floating, about 62pt high, 21pt from the edges"], ["Common widths", "375 · 393 · 402 · 430 · 440pt"]].map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</tbody></table>`;
    } else if (id === "accessibility") {
      body = head("Accessible by default: enough contrast, large targets, visible focus and support for people's settings.") +
        `<table class="specs"><tbody>${(pk === "web" ? [["Contrast", "4.5:1 for text, 3:1 for icons and control borders. Atlassian's text tokens are tuned to pass on their surfaces."], ["Focus", "2px color.border.focused ring with 2px offset on every interactive element."], ["Targets", "24 × 24px minimum (WCAG 2.2); 32px buttons by default, 44px on touch screens."], ["Colour alone", "Pair status colour with an icon or text. Lozenges and section messages do this by design."], ["Motion", "All animation stops under prefers-reduced-motion."], ["Zoom", "Layouts reflow at 200% zoom and 320px width."]] : [["Dynamic Type", "Every text style scales from xSmall to AX5. Avoid fixed heights on text containers."], ["Targets", "44 × 44pt minimum for anything tappable."], ["Contrast", "4.5:1 for text; system colours adjust automatically with Increase Contrast."], ["VoiceOver", "Label icon-only buttons; group a cell's content into one element."], ["Reduce Motion", "Replace slides and springs with fades."], ["Colour alone", "Never use colour as the only signal; add a symbol or text."]]).map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</tbody></table>`;
    }
    const idx = FOUNDATIONS.indexOf(f), prev = FOUNDATIONS[idx - 1], next = FOUNDATIONS[idx + 1];
    return `<div class="doc">${body}<div class="pager">${prev ? `<a href="#/${pk}/foundations/${prev[0]}"><small>Previous</small>${prev[1]}</a>` : "<span></span>"}${next ? `<a href="#/${pk}/foundations/${next[0]}"><small>Next</small>${next[1]}</a>` : ""}</div></div>`;
  }

  // ---------------------------------------------------------------- get started
  function pageStart(id) {
    const pre = (s) => `<pre class="code-card"><code>${highlight(s)}</code></pre>`;
    const pages = {
      installation: `<h1>Installation</h1><p class="lede">Sutra is plain CSS plus copy-and-paste markup, so it works with React, Angular, Vue or no framework at all.</p>
        <ol class="steps"><li><b>Install from GitHub</b>${pre(`npm install github:kushagraathale/designsystem`)}</li>
        <li><b>Import one bundle per platform</b><p class="muted">Each bundle contains the tokens and every component class. Use the web bundle for browser products and the iOS bundle for mobile web, PWAs, Capacitor or Ionic apps.</p>${pre(`// React (main.tsx)\nimport "${PKG}/dist/sutra-web.css";\nimport "${PKG}/dist/sutra-ios.css";`)}${pre(`// Angular (angular.json → build → options)\n"styles": [\n  "node_modules/${PKG}/dist/sutra-web.css",\n  "src/styles.css"\n]`)}</li>
        <li><b>Add the interactions</b><p class="muted">One small script makes every component work: menus open, tabs switch, sliders drag, toasts dismiss, and the motion components animate. It has no dependencies, works with markup rendered by any framework, and stops movement for people who prefer reduced motion.</p>${pre(`// React or Vue (main.tsx)\nimport "${PKG}/dist/sutra.js";`)}${pre(`// Angular (angular.json → build → options)\n"scripts": ["node_modules/${PKG}/dist/sutra.js"]`)}${pre(`<!-- Plain HTML -->\n<script src="node_modules/${PKG}/dist/sutra.js" defer></script>`)}</li>
        <li><b>Load the fonts</b><p class="muted">Web components use Inter. iOS components use the system font, which is San Francisco on Apple devices.</p>${pre(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400..700&display=swap">`)}</li>
        <li><b>Copy a component</b><p class="muted">Open any component, choose React, Angular or HTML, and press Copy code. Wrap your app in <code>un-root</code> or <code>ios-root</code> once.</p></li>
        <li><b>Switch to dark mode</b>${pre(`document.documentElement.dataset.theme = "dark"; // or "light"\n// Without the attribute, Sutra follows prefers-color-scheme.`)}</li></ol>`,
      figma: `<h1>Figma workflow</h1><p class="lede">Every example, swatch and icon can go straight into Figma as editable layers, and the tokens can become Figma variables.</p>
        <h2>Copy components</h2><ol class="steps"><li><b>Press Copy to Figma</b> on any example.</li><li><b>In Figma, press ⌘V</b> (Ctrl+V on Windows). The SVG becomes a frame of vector layers with real text layers, named after each part (for example “btn / primary”).</li><li><b>Install the fonts</b> so text stays editable: Inter from Google Fonts, and SF Pro from Apple's developer fonts page.</li></ol>
        <div class="callout"><b>What carries over:</b> fills, strokes, corner radii, gradients, drop shadows, clipping and text. Background blur on glass materials doesn't, so add a Background blur effect (about 30) to those layers after pasting.</div>
        <h2>Import tokens as variables</h2><ol class="steps"><li><b>Download</b> <a href="packages/tokens/figma-tokens-studio.json" download>figma-tokens-studio.json</a>.</li><li><b>Open the Tokens Studio for Figma plugin</b>, choose Load from file, and pick the JSON.</li><li><b>Export to Figma variables.</b> You get collections for web and iOS, each with Light and Dark modes.</li></ol>
        <p class="muted">A W3C Design Tokens version is also available: <a href="packages/tokens/tokens.json" download>tokens.json</a>.</p>`,
      tokens: `<h1>Design tokens</h1><p class="lede">${counts.tokens} tokens, generated from source so they never drift.</p>
        <table class="specs"><tbody><tr><th>packages/tokens/web.css</th><td>Atlassian colour, elevation, spacing, radius, typography and motion tokens as <code>--ds-*</code> variables, light and dark.</td></tr><tr><th>packages/tokens/ios.css</th><td>Apple system colours, Dynamic Type styles, spacing, radius, materials and springs as <code>--ios-*</code> variables.</td></tr><tr><th>packages/tokens/tokens.json</th><td>W3C Design Tokens format for Style Dictionary and similar tools.</td></tr><tr><th>packages/tokens/figma-tokens-studio.json</th><td>Tokens Studio format for Figma variables.</td></tr></tbody></table>
        <h2>Regenerate</h2>${pre(`npm install\nnpm run build:tokens   # reads @atlaskit/tokens, writes packages/tokens and dist/`)}`,
      about: `<h1>About and credits</h1><p class="lede">Sutra is an independent design system that implements two public design foundations side by side. It isn't affiliated with or endorsed by Atlassian or Apple.</p>
        <table class="specs"><tbody><tr><th>Web foundations</th><td>Token names and structure come from <a href="https://www.npmjs.com/package/@atlaskit/tokens" target="_blank" rel="noopener">@atlaskit/tokens</a> (Apache License 2.0, © Atlassian). Colour values are remapped onto ramps from <a href="https://tailwindcss.com" target="_blank" rel="noopener">Tailwind CSS</a> (MIT) in <code>scripts/sutra-palette.mjs</code>. Guidance links point to atlassian.design.</td></tr><tr><th>Interactive and motion components</th><td>Component types such as the dock, dynamic island, number flow and hold-to-confirm were identified by reviewing the public catalogues of <a href="https://easyui.site" target="_blank" rel="noopener">Easy UI</a>, <a href="https://paceui.com" target="_blank" rel="noopener">PaceUI</a> and <a href="https://skiper-ui.com" target="_blank" rel="noopener">Skiper UI</a>. Sutra's versions are written from scratch on Sutra tokens; no code or artwork was copied. Behaviour lives in <code>dist/sutra.js</code>.</td></tr><tr><th>Mobile foundations</th><td>Colour and type values follow the tables in Apple's Human Interface Guidelines. Component styling is original CSS.</td></tr><tr><th>Fonts</th><td>Inter (SIL Open Font License) is the web typeface. San Francisco is used only through the system font stack.</td></tr><tr><th>Icons</th><td>Original to Sutra, MIT licensed. SF Symbols and Atlassian icons are not included.</td></tr><tr><th>Trademarks</th><td>Atlassian, Apple, iPhone and iOS are trademarks of their owners.</td></tr></tbody></table>`,
    };
    return `<div class="doc">${pages[id] || notFound()}</div>`;
  }
  const notFound = () => `<div class="doc"><h1>Page not found</h1><p class="lede">That page doesn't exist. <a href="#/">Go home</a>.</p></div>`;

  // ================================================================ ROUTER
  function route() {
    const parts = (location.hash.replace(/^#\/?/, "") || "").split("/").filter(Boolean);
    STORE.clear(); exampleSeq = 0;
    const app = $("#app"); let side = null, html = "", full = false, cur = "";
    const [a, b, c] = parts;
    if (!a) { html = pageHome(); full = true; }
    else if (a === "start") { side = "start"; cur = b || "installation"; html = pageStart(cur); }
    else if (P[a]) {
      side = a;
      if (!b) { cur = "overview"; html = pageOverview(a); }
      else if (b === "components" && !c) { cur = "components"; html = pageComponents(a); }
      else if (b === "components") { cur = "c:" + c; html = pageComponent(a, c); }
      else if (b === "patterns") { cur = "p:" + c; html = pagePattern(a, c); }
      else if (b === "templates" && !c) { cur = "templates"; html = pageTemplates(a); }
      else if (b === "templates") { cur = "t:" + c; html = pageTemplate(a, c); }
      else if (b === "foundations") { cur = "f:" + c; html = foundation(a, c); }
      else html = notFound();
    } else { html = notFound(); full = true; }
    app.className = full ? "layout layout--full" : "layout";
    app.innerHTML = full ? `<main class="main" id="main">${html}${footer()}</main>` : `<aside class="side" aria-label="Section navigation">${sidebar(side, cur)}</aside><main class="main" id="main">${html}${footer()}</main>`;
    $$(".gnav-links a").forEach((l) => l.setAttribute("aria-current", l.dataset.sec === (a || "home") ? "page" : "false"));
    document.title = (($("h1", app) || {}).innerText || "Sutra").replace(/\s+/g, " ").trim() + (a ? " · Sutra Design System" : "");
    setMenu(false);
    window.scrollTo(0, 0);
    const curLink = $(".side [aria-current='page']"), sideEl = $(".side"); if (curLink && sideEl) sideEl.scrollTop = curLink.offsetTop - sideEl.clientHeight / 2;
    fitThumbs(); if (document.fonts) document.fonts.ready.then(fitThumbs);
  }
  const footer = () => `<footer class="footer">Sutra Design System · <a href="${REPO}" target="_blank" rel="noopener">GitHub</a> · Web token structure from @atlaskit/tokens (Apache-2.0), colours from Tailwind CSS ramps (MIT). Mobile values from Apple's Human Interface Guidelines. Not affiliated with Atlassian or Apple.</footer>`;
  function setMenu(open) {
    document.body.classList.toggle("side-open", open);
    const b = $("#menu-btn"); if (b) { b.setAttribute("aria-expanded", open); b.setAttribute("aria-label", open ? "Close navigation" : "Open navigation"); }
  }
  window.addEventListener("hashchange", route);
  document.addEventListener("keydown", (e) => {
    const tab = e.target.closest && e.target.closest("[role=tab]"); if (!tab) return;
    const tabs = $$("[role=tab]", tab.parentElement), i = tabs.indexOf(tab);
    const j = e.key === "ArrowRight" ? (i + 1) % tabs.length : e.key === "ArrowLeft" ? (i - 1 + tabs.length) % tabs.length : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : -1;
    if (j < 0) return; e.preventDefault(); tabs[j].focus(); tabs[j].click();
  });

  // ================================================================ INTERACTIONS
  document.addEventListener("click", async (e) => {
    const t = e.target;
    const jump = t.closest("[data-jump]");
    if (jump) { const el = document.getElementById(jump.dataset.jump); if (el) { el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); } return; }
    const tab = t.closest(".stage .tabs button");
    if (tab) {
      const st = tab.closest(".stage"), view = tab.dataset.view;
      $$(".tabs button", st).forEach((b) => { b.setAttribute("aria-selected", b === tab); b.tabIndex = b === tab ? 0 : -1; });
      st.dataset.view = view;
      if (view !== "preview") $(".code code", st).innerHTML = highlight(codeFor(STORE.get(st.dataset.key), view));
      return;
    }
    const act = t.closest(".act[data-act]");
    if (act) {
      const st = act.closest(".stage"), data = STORE.get(st.dataset.key);
      if (act.dataset.act === "reset") { const r = $(".export-root", st); r.innerHTML = data.ex.html; if (window.Sutra) window.Sutra.hydrate(r); toast("Example reset"); return; }
      if (act.dataset.act === "code") { const v = st.dataset.view === "preview" ? "react" : st.dataset.view; await copyText(codeFor(data, v)); toast(`${v === "css" ? "CSS" : v === "html" ? "HTML" : v[0].toUpperCase() + v.slice(1)} code copied`); }
      else {
        const wasHidden = st.dataset.view !== "preview"; if (wasHidden) st.dataset.view = "preview";
        const svg = exportSVG($(".export-root", st));
        if (wasHidden) st.dataset.view = $(".tabs [aria-selected='true']", st).dataset.view;
        if (act.dataset.act === "svg") { download(`${kebab(data.comp.name + " " + data.ex.title)}.svg`, svg); toast("SVG downloaded"); }
        else { await copyText(svg); toast("Copied. Press ⌘V in Figma to paste as editable layers."); }
      }
      act.classList.add("done"); setTimeout(() => act.classList.remove("done"), 1200);
      return;
    }
    const sw = t.closest("[data-copy]"); if (sw) { await copyText(sw.dataset.copy); toast(`Copied ${sw.dataset.copy}`); return; }
    const icn = t.closest("[data-icon]"); if (icn) { const svg = window.ic(icn.dataset.icon, 24).replace('class="ic" ', 'xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true"', ""); await copyText(svg); toast(`Copied “${icn.dataset.icon}” SVG`); return; }
    if (t.closest("#play-motion")) { $$(".motion-track").forEach((tr) => { const dot = $(".motion-dot", tr); dot.style.transition = "none"; tr.classList.remove("go"); void dot.offsetWidth; dot.style.transition = `left ${tr.dataset.dur} ${tr.dataset.ease}`; tr.classList.add("go"); }); return; }
    if (t.closest("#menu-btn")) { setMenu(!document.body.classList.contains("side-open")); return; }
    if (document.body.classList.contains("side-open") && !t.closest(".side")) { setMenu(false); return; }
    if (t.closest(".canvas a[href='#'], .card-thumb a")) e.preventDefault();
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "tok-filter") { const q = e.target.value.toLowerCase(); $$("#tok-groups .swatch").forEach((s) => (s.style.display = s.textContent.toLowerCase().includes(q) ? "" : "none")); $$("#tok-groups h2").forEach((h) => { const g = h.nextElementSibling; h.style.display = g.querySelector(".swatch:not([style*='none'])") ? "" : "none"; g.style.display = h.style.display; }); }
    if (e.target.id === "icon-filter") { const q = e.target.value.toLowerCase(); $$("#icon-grid .icon-cell").forEach((s) => (s.style.display = s.dataset.icon.includes(q) ? "" : "none")); }
  });

  // ---------------------------------------------------------------- search palette
  const INDEX = [
    ...["web", "ios"].flatMap((pk) => [
      ...P[pk].reg.map((c) => ({ t: c.name, s: `${P[pk].label} · ${c.category}`, h: `#/${pk}/components/${c.id}` })),
      ...window.PATTERNS[pk].map((x) => ({ t: x.name, s: `${P[pk].label} · Pattern`, h: `#/${pk}/patterns/${x.id}` })),
      ...TPL(pk).map((x) => ({ t: x.name, s: `${P[pk].label} · Template`, h: `#/${pk}/templates/${x.id}` })),
      ...FOUNDATIONS.map(([id, l]) => ({ t: l, s: `${P[pk].label} · Foundation`, h: `#/${pk}/foundations/${id}` })),
    ]),
    ...START.map(([id, l]) => ({ t: l, s: "Get started", h: `#/start/${id}` })),
  ];
  const pal = $("#palette"), pin = $("#palette input"), pul = $("#palette ul");
  let sel = 0;
  const renderPal = () => { const q = pin.value.toLowerCase().trim(); const res = INDEX.filter((x) => !q || (x.t + " " + x.s).toLowerCase().includes(q)).slice(0, 40); sel = Math.min(sel, res.length - 1); pul.innerHTML = res.map((x, i) => `<li><a href="${x.h}" aria-selected="${i === sel}">${x.t}<small>${x.s}</small></a></li>`).join("") || '<li style="padding:14px;color:var(--text2)">No results</li>'; };
  const openPal = () => { pal.classList.add("open"); pin.value = ""; sel = 0; renderPal(); setTimeout(() => pin.focus(), 10); };
  const closePal = () => pal.classList.remove("open");
  $("#search-btn").addEventListener("click", openPal);
  pal.addEventListener("click", (e) => { if (e.target === pal || e.target.closest("a")) closePal(); });
  pin.addEventListener("input", () => { sel = 0; renderPal(); });
  pin.addEventListener("keydown", (e) => { const items = $$("a", pul); if (e.key === "ArrowDown") { sel = Math.min(sel + 1, items.length - 1); renderPal(); e.preventDefault(); } if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); renderPal(); e.preventDefault(); } if (e.key === "Enter" && items[sel]) { location.hash = items[sel].getAttribute("href"); closePal(); } });
  document.addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.classList.contains("open") ? closePal() : openPal(); } if (e.key === "Escape") { closePal(); setMenu(false); } if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); openPal(); } });

  route();
})();
