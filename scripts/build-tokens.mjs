// Builds every token artifact from two sources:
//   Web    -> the upstream Apache-2.0 token package in devDependencies (see NOTICE), on the Sutra palette
//   Mobile -> the iOS system colour and Dynamic Type "Large" tables below
// Usage: npm run build:tokens   (or TOKENS_SOURCE=/path/to/package node scripts/build-tokens.mjs)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const atk = process.env.TOKENS_SOURCE || join(root, "node_modules/@atlaskit/tokens");
const art = join(atk, "dist/esm/artifacts");
const load = async (p) => (await import(pathToFileURL(join(art, p)).href)).default;

const decls = (css) => {
  const out = {};
  for (const m of css.matchAll(/(--ds-[a-z0-9.-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
};

const light = decls(await load("themes/atlassian-light.js"));
const dark = decls(await load("themes/atlassian-dark.js"));
const spacing = decls(await load("themes/atlassian-spacing.js"));
const shape = decls(await load("themes/atlassian-shape.js"));
const motion = decls(await load("themes/atlassian-motion.js"));
const typeRaw = decls(await load("themes/atlassian-typography.js"));
const rawLight = (await import(pathToFileURL(join(art, "tokens-raw/atlassian-light.js")).href)).default;
const rawDark = (await import(pathToFileURL(join(art, "tokens-raw/atlassian-dark.js")).href)).default;

// ---------- Sutra web theme (BoardUI-inspired look on the upstream semantic structure) ----------
// Every colour token keeps its meaning; only the palette under it changes (scripts/sutra-palette.mjs),
// then a few tokens are tuned by hand to the values measured on boardui.com.
const { PALETTE, RAMPS } = await import(pathToFileURL(join(root, "scripts/sutra-palette.mjs")).href);
const cssName = (clean) => "--ds-" + clean.replace(/^color\./, "").replace(/^elevation\./, "").replace(/\./g, "-");
const rebase = (raw, decl) => {
  for (const t of raw) {
    if (t.attributes?.state !== "active") continue;
    const k = cssName(t.cleanName), ref = t.original?.value;
    if (!(k in decl) || typeof ref !== "string") continue;
    if (PALETTE[ref]) decl[k] = PALETTE[ref];
    else if (/^#(388BFF|1D7AFC)/i.test(ref)) decl[k] = "#2b7fff" + ref.slice(7);
  }
};
const atlLight = { ...light }, atlDark = { ...dark };
rebase(rawLight, light);
rebase(rawDark, dark);
const THEME = {
  light: {
    "--ds-text": "#0a0a0a", "--ds-text-subtle": "#4a4a4a", "--ds-text-subtlest": "#666666",
    "--ds-icon": "#0a0a0a", "--ds-icon-subtle": "#5c5c5c",
    "--ds-border": "#ebebeb", "--ds-border-bold": "#737373", "--ds-border-input": "#737373", "--ds-border-focused": "#2b7fff",
    "--ds-surface": "#ffffff", "--ds-surface-hovered": "#f7f7f7", "--ds-surface-pressed": "#ebebeb",
    "--ds-surface-sunken": "#f7f7f7", "--ds-surface-raised": "#ffffff", "--ds-surface-raised-hovered": "#f7f7f7", "--ds-surface-raised-pressed": "#ebebeb",
    "--ds-surface-overlay": "#ffffff", "--ds-surface-overlay-hovered": "#f7f7f7", "--ds-surface-overlay-pressed": "#ebebeb",
    "--ds-background-input": "#ffffff", "--ds-background-input-hovered": "#fafafa", "--ds-background-input-pressed": "#ffffff",
    "--ds-background-neutral": "#f2f2f2", "--ds-background-neutral-hovered": "#ebebeb", "--ds-background-neutral-pressed": "#d4d4d4",
    "--ds-background-neutral-subtle-hovered": "#f5f5f5", "--ds-background-neutral-subtle-pressed": "#ebebeb",
    "--ds-background-brand-bold": "#155dfc", "--ds-background-brand-bold-hovered": "#1447e6", "--ds-background-brand-bold-pressed": "#193cb8",
    "--ds-background-selected": "#eff6ff", "--ds-background-selected-hovered": "#dbeafe", "--ds-background-selected-pressed": "#bedbff",
    "--ds-background-selected-bold": "#155dfc", "--ds-background-selected-bold-hovered": "#1447e6", "--ds-background-selected-bold-pressed": "#193cb8",
    "--ds-text-selected": "#1447e6", "--ds-icon-selected": "#155dfc", "--ds-border-selected": "#2b7fff", "--ds-text-brand": "#155dfc", "--ds-icon-brand": "#1447e6", "--ds-background-brand-subtlest-pressed": "#dbeafe",
    "--ds-link": "#1447e6", "--ds-link-pressed": "#193cb8",
    "--ds-skeleton": "#f2f2f2", "--ds-skeleton-subtle": "#f7f7f7",
    "--ds-shadow-raised": "0 0 0 1px #ebebeb, 0 1px 2px 0 rgba(0, 0, 0, 0.05)",
    "--ds-shadow-overlay": "0 0 0 1px rgba(0, 0, 0, 0.06), 0 1px 12px 0 rgba(0, 0, 0, 0.06), 0 8px 24px -4px rgba(0, 0, 0, 0.10)",
    "--ds-shadow-overflow": "0 0 8px rgba(0, 0, 0, 0.08), 0 0 1px rgba(0, 0, 0, 0.12)",
  },
  dark: {
    "--ds-text": "#fafafa", "--ds-text-subtle": "#c4c4c4", "--ds-text-subtlest": "#a1a1a1",
    "--ds-icon": "#fafafa", "--ds-icon-subtle": "#a1a1a1",
    "--ds-border": "#262626", "--ds-border-bold": "#8f8f8f", "--ds-border-input": "#8f8f8f", "--ds-border-focused": "#51a2ff",
    "--ds-surface": "#121212", "--ds-surface-hovered": "#1c1c1c", "--ds-surface-pressed": "#262626",
    "--ds-surface-sunken": "#0a0a0a", "--ds-surface-raised": "#171717", "--ds-surface-raised-hovered": "#1f1f1f", "--ds-surface-raised-pressed": "#262626",
    "--ds-surface-overlay": "#1c1c1c", "--ds-surface-overlay-hovered": "#262626", "--ds-surface-overlay-pressed": "#2e2e2e",
    "--ds-background-input": "#171717", "--ds-background-input-hovered": "#1c1c1c", "--ds-background-input-pressed": "#171717",
    "--ds-background-neutral": "#262626", "--ds-background-neutral-hovered": "#2e2e2e", "--ds-background-neutral-pressed": "#404040",
    "--ds-background-neutral-subtle-hovered": "#1f1f1f", "--ds-background-neutral-subtle-pressed": "#262626",
    "--ds-background-brand-bold": "#51a2ff", "--ds-background-brand-bold-hovered": "#8ec5ff", "--ds-background-brand-bold-pressed": "#bedbff",
    "--ds-background-selected": "#16255680", "--ds-background-selected-hovered": "#162556", "--ds-background-selected-pressed": "#1c398e",
    "--ds-background-selected-bold": "#51a2ff", "--ds-background-selected-bold-hovered": "#8ec5ff", "--ds-background-selected-bold-pressed": "#bedbff",
    "--ds-text-selected": "#8ec5ff", "--ds-icon-selected": "#8ec5ff", "--ds-border-selected": "#51a2ff", "--ds-text-brand": "#8ec5ff", "--ds-icon-brand": "#8ec5ff",
    "--ds-link": "#8ec5ff", "--ds-link-pressed": "#bedbff",
    "--ds-skeleton": "#262626", "--ds-skeleton-subtle": "#1c1c1c",
    "--ds-shadow-raised": "0 0 0 1px #262626, 0 1px 2px 0 rgba(0, 0, 0, 0.3)",
    "--ds-shadow-overlay": "0 0 0 1px rgba(255, 255, 255, 0.08), 0 8px 24px -4px rgba(0, 0, 0, 0.6)",
    "--ds-shadow-overflow": "0 0 8px rgba(0, 0, 0, 0.5), 0 0 1px rgba(255, 255, 255, 0.1)",
  },
};
for (const [k, v] of Object.entries(THEME.light)) { if (!(k in light)) throw new Error("unknown light token " + k); light[k] = v; }
for (const [k, v] of Object.entries(THEME.dark)) { if (!(k in dark)) throw new Error("unknown dark token " + k); dark[k] = v; }
// Contrast pass: Tailwind's steps sit slightly lighter than the upstream palette, so any foreground/background pair that met
// its target with the upstream values but misses it here moves its foreground one ramp step at a time until it passes.
{
  const { generatedPairs } = await import(pathToFileURL(join(art, "generated-pairs.js")).href);
  const tok = (c) => "--ds-" + c.replace(/^color\./, "").replace(/\./g, "-");
  const rgb = (v) => { if (!/^#[0-9a-f]{6}/i.test(v || "")) return null; const h = v.slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1); };
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const lum = (x) => { const [r, g, b] = x.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (T, p) => { const s = rgb(T["--ds-surface"]), f = rgb(T[tok(p.foreground)]), b = rgb(T[tok(p.background)]); if (!s || !f || !b) return null; const bg = over(b, s), fg = over(f, bg); return [(Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05), lum(fg) < lum(bg)]; };
  const rampOf = (v) => { const base = v.slice(0, 7).toLowerCase(); for (const r of Object.values(RAMPS)) { const i = r.indexOf(base); if (i >= 0) return [r, i]; } return null; };
  const fixed = new Set([...Object.keys(THEME.light), ...Object.keys(THEME.dark)]);
  for (const [T, A] of [[light, atlLight], [dark, atlDark]]) {
    for (let pass = 0; pass < 6; pass++) {
      let changed = 0;
      for (const p of generatedPairs) {
        const k = tok(p.foreground), was = ratio(A, p), now = ratio(T, p);
        if (!was || !now || fixed.has(k) || was[0] < p.desiredContrast - 0.01 || now[0] >= p.desiredContrast - 0.01) continue;
        const at = rampOf(T[k]); if (!at) continue;
        const [r, i] = at, j = now[1] ? i + 1 : i - 1; if (j < 0 || j >= r.length) continue;
        T[k] = r[j] + T[k].slice(7); changed++;
      }
      if (!changed) break;
    }
  }
}
// Radius: BoardUI's softer scale (badges 6, controls 10, cards 16, panels 20, sheets 24).
Object.assign(shape, { "--ds-radius-xsmall": "0.25rem", "--ds-radius-small": "0.375rem", "--ds-radius-medium": "0.625rem", "--ds-radius-large": "1rem", "--ds-radius-xlarge": "1.25rem", "--ds-radius-xxlarge": "1.5rem" });

// The upstream brand typefaces aren't redistributable: every sans family becomes Inter (open licence, same tall
// x-height feel) and the code family falls back to the system monospace stack.
const FONT = `"Inter", ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Ubuntu, "Helvetica Neue", sans-serif`;
const MONO = `ui-monospace, Menlo, "Segoe UI Mono", "Ubuntu Mono", monospace`;
const typography = Object.fromEntries(
  Object.entries(typeRaw).map(([k, v]) => [k, v
    .replace(/"[^"]+", ui-sans-serif, [^,]+, BlinkMacSystemFont, "Segoe UI", Ubuntu, "Helvetica Neue", sans-serif/g, FONT)
    .replace(/"[^"]+", ui-monospace, Menlo, "Segoe UI Mono", "Ubuntu Mono", monospace/g, MONO)])
);
// BoardUI sets headings and numbers in Inter Medium (500); small headings stay Semibold so they hold up at 12-14px.
for (const k of Object.keys(typography)) {
  if (/--ds-font-(heading-(xxlarge|xlarge|large|medium)|metric-)/.test(k)) typography[k] = typography[k].replace(/normal 653 /, "normal 500 ");
  else typography[k] = typography[k].replace(/normal 653 /, "normal 600 ");
}
typography["--ds-font-weight-bold"] = "600";
const motionPick = Object.fromEntries(Object.entries(motion).filter(([k]) => /^--ds-(duration|easing)-/.test(k)));

const desc = {};
for (const t of rawLight) {
  if (t.attributes?.state !== "active") continue;
  const css = "--ds-" + t.cleanName.replace(/^color\./, "").replace(/^elevation\./, "").replace(/\./g, "-");
  desc[css] = t.attributes.description || "";
}

// ---------- iOS ----------
const rgba = (r, g, b, a) => `rgba(${r}, ${g}, ${b}, ${a})`;
const ios = {
  colors: [
    // [token, label, light, dark, group, use]
    ["red", "Red", "#FF3B30", "#FF453A", "System colors", "Destructive actions, errors"],
    ["orange", "Orange", "#FF9500", "#FF9F0A", "System colors", "Warnings, energy"],
    ["yellow", "Yellow", "#FFCC00", "#FFD60A", "System colors", "Highlights, favourites"],
    ["green", "Green", "#34C759", "#30D158", "System colors", "Success, toggles on"],
    ["mint", "Mint", "#00C7BE", "#63E6E2", "System colors", "Fresh, secondary accent"],
    ["teal", "Teal", "#30B0C7", "#40CBE0", "System colors", "Secondary accent"],
    ["cyan", "Cyan", "#32ADE6", "#64D2FF", "System colors", "Information"],
    ["blue", "Blue", "#007AFF", "#0A84FF", "System colors", "Default tint: links, buttons, selection"],
    ["indigo", "Indigo", "#5856D6", "#5E5CE6", "System colors", "Accent"],
    ["purple", "Purple", "#AF52DE", "#BF5AF2", "System colors", "Accent"],
    ["pink", "Pink", "#FF2D55", "#FF375F", "System colors", "Accent, love"],
    ["brown", "Brown", "#A2845E", "#AC8E68", "System colors", "Earthy accent"],
    ["gray", "Gray", "#8E8E93", "#8E8E93", "System grays", "Neutral icons"],
    ["gray2", "Gray 2", "#AEAEB2", "#636366", "System grays", "Neutral"],
    ["gray3", "Gray 3", "#C7C7CC", "#48484A", "System grays", "Neutral"],
    ["gray4", "Gray 4", "#D1D1D6", "#3A3A3C", "System grays", "Neutral"],
    ["gray5", "Gray 5", "#E5E5EA", "#2C2C2E", "System grays", "Neutral"],
    ["gray6", "Gray 6", "#F2F2F7", "#1C1C1E", "System grays", "Neutral"],
    ["label", "Label", "#000000", "#FFFFFF", "Labels", "Primary text"],
    ["secondary-label", "Secondary label", rgba(60, 60, 67, 0.6), rgba(235, 235, 245, 0.6), "Labels", "Secondary text"],
    ["tertiary-label", "Tertiary label", rgba(60, 60, 67, 0.3), rgba(235, 235, 245, 0.3), "Labels", "Tertiary text"],
    ["quaternary-label", "Quaternary label", rgba(60, 60, 67, 0.18), rgba(235, 235, 245, 0.16), "Labels", "Watermarks, disabled text"],
    ["placeholder-text", "Placeholder text", rgba(60, 60, 67, 0.3), rgba(235, 235, 245, 0.3), "Labels", "Placeholder in fields"],
    ["link", "Link", "#007AFF", "#0984FF", "Labels", "Text that acts as a link"],
    ["fill", "System fill", rgba(120, 120, 128, 0.2), rgba(120, 120, 128, 0.36), "Fills", "Thin, small shapes (slider track)"],
    ["secondary-fill", "Secondary fill", rgba(120, 120, 128, 0.16), rgba(120, 120, 128, 0.32), "Fills", "Medium shapes (switch background)"],
    ["tertiary-fill", "Tertiary fill", rgba(118, 118, 128, 0.12), rgba(118, 118, 128, 0.24), "Fills", "Large shapes (fields, segmented)"],
    ["quaternary-fill", "Quaternary fill", rgba(116, 116, 128, 0.08), rgba(118, 118, 128, 0.18), "Fills", "Large areas with complex content"],
    ["background", "System background", "#FFFFFF", "#000000", "Backgrounds", "Main view background"],
    ["secondary-background", "Secondary background", "#F2F2F7", "#1C1C1E", "Backgrounds", "Content layered on the main background"],
    ["tertiary-background", "Tertiary background", "#FFFFFF", "#2C2C2E", "Backgrounds", "Content layered on secondary"],
    ["grouped-background", "Grouped background", "#F2F2F7", "#000000", "Grouped backgrounds", "Behind inset grouped lists"],
    ["secondary-grouped-background", "Secondary grouped background", "#FFFFFF", "#1C1C1E", "Grouped backgrounds", "List cells in grouped lists"],
    ["tertiary-grouped-background", "Tertiary grouped background", "#F2F2F7", "#2C2C2E", "Grouped backgrounds", "Content inside grouped cells"],
    ["separator", "Separator", rgba(60, 60, 67, 0.29), rgba(84, 84, 88, 0.6), "Separators", "Hairlines that let content show through"],
    ["opaque-separator", "Opaque separator", "#C6C6C8", "#38383A", "Separators", "Hairlines that hide content beneath"],
  ],
  // Dynamic Type, "Large (default)" column, with the published tracking values.
  type: [
    ["large-title", "Large Title", 34, 41, 400, 700, 0.4],
    ["title1", "Title 1", 28, 34, 400, 700, 0.38],
    ["title2", "Title 2", 22, 28, 400, 700, -0.26],
    ["title3", "Title 3", 20, 25, 400, 600, -0.45],
    ["headline", "Headline", 17, 22, 600, 600, -0.43],
    ["body", "Body", 17, 22, 400, 600, -0.43],
    ["callout", "Callout", 16, 21, 400, 600, -0.31],
    ["subheadline", "Subheadline", 15, 20, 400, 600, -0.23],
    ["footnote", "Footnote", 13, 18, 400, 600, -0.08],
    ["caption1", "Caption 1", 12, 16, 400, 600, 0],
    ["caption2", "Caption 2", 11, 13, 400, 600, 0.06],
  ],
  // 4pt grid; 16 compact margin, 20 regular margin, 44 minimum hit target.
  space: [["0", 0], ["050", 2], ["100", 4], ["150", 6], ["200", 8], ["300", 12], ["400", 16], ["500", 20], ["600", 24], ["800", 32], ["1100", 44], ["1200", 48]],
  // There is no published iOS radius scale; these are the radii system components use (continuous corners).
  radius: [["xs", 4], ["sm", 8], ["md", 10], ["lg", 12], ["xl", 16], ["2xl", 22], ["3xl", 26], ["sheet", 38], ["full", 999]],
  // SwiftUI spring presets rendered as CSS linear() curves (approximate).
  motion: [
    ["duration-fast", "200ms"], ["duration-default", "350ms"], ["duration-slow", "500ms"],
    ["ease-default", "cubic-bezier(0.25, 0.1, 0.25, 1)"],
    ["spring-smooth", "cubic-bezier(0.32, 0.72, 0, 1)"],
    ["spring-snappy", "cubic-bezier(0.2, 0.9, 0.25, 1.05)"],
    ["spring-bouncy", "linear(0, 0.157 4.8%, 0.524 11.6%, 0.892 19.4%, 1.04 24.4%, 1.096 29.4%, 1.074 36.1%, 1.012 47.6%, 0.992 58.3%, 1)"],
  ],
};

// ---------- write CSS ----------
const block = (sel, obj) => `${sel} {\n${Object.entries(obj).map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}\n`;
const header = (s) => `/* Sutra Design System - ${s}\n   Generated by scripts/build-tokens.mjs. Do not edit by hand. */\n`;

const webStatic = { ...spacing, ...shape, ...typography, ...motionPick };
const webCss =
  header("Web tokens (includes Apache-2.0 values modified for Sutra, see NOTICE; palette in scripts/sutra-palette.mjs)") +
  block(':root, [data-theme="light"]', { "color-scheme": "light", ...light, ...webStatic }) +
  block('[data-theme="dark"]', { "color-scheme": "dark", ...dark }) +
  `@media (prefers-color-scheme: dark) {\n${block(':root:not([data-theme="light"])', { "color-scheme": "dark", ...dark }).replace(/^/gm, "  ")}}\n`;

const iosVars = (mode) => Object.fromEntries(ios.colors.map(([t, , l, d]) => [`--ios-${t}`, mode === "light" ? l : d]));
const iosStatic = {
  "--ios-tint": "var(--ios-blue)",
  "--ios-font": `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro", system-ui, "Helvetica Neue", sans-serif`,
  "--ios-font-rounded": `ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif`,
  ...Object.fromEntries(ios.type.flatMap(([t, , s, l, w, ew, tr]) => [
    [`--ios-font-${t}`, `${w} ${s}px/${l}px var(--ios-font)`],
    [`--ios-font-${t}-emphasized`, `${ew} ${s}px/${l}px var(--ios-font)`],
    [`--ios-tracking-${t}`, `${tr}px`],
  ])),
  ...Object.fromEntries(ios.space.map(([k, v]) => [`--ios-space-${k}`, `${v}px`])),
  ...Object.fromEntries(ios.radius.map(([k, v]) => [`--ios-radius-${k}`, `${v}px`])),
  ...Object.fromEntries(ios.motion.map(([k, v]) => [`--ios-${k}`, v])),
  "--ios-material-ultrathin": "saturate(180%) blur(10px)",
  "--ios-material-thin": "saturate(180%) blur(20px)",
  "--ios-material-regular": "saturate(180%) blur(30px)",
  "--ios-material-thick": "saturate(180%) blur(40px)",
};
const glass = (mode) => mode === "light"
  ? { "--ios-glass": "rgba(255, 255, 255, 0.62)", "--ios-glass-edge": "rgba(255, 255, 255, 0.85)", "--ios-glass-shadow": "0 8px 32px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.06)", "--ios-shadow-menu": "0 10px 40px rgba(0, 0, 0, 0.18), 0 0 1px rgba(0, 0, 0, 0.2)", "--ios-dimming": "rgba(0, 0, 0, 0.2)" }
  : { "--ios-glass": "rgba(40, 40, 44, 0.62)", "--ios-glass-edge": "rgba(255, 255, 255, 0.14)", "--ios-glass-shadow": "0 8px 32px rgba(0, 0, 0, 0.5), 0 1px 2px rgba(0, 0, 0, 0.3)", "--ios-shadow-menu": "0 10px 40px rgba(0, 0, 0, 0.6), 0 0 1px rgba(255, 255, 255, 0.2)", "--ios-dimming": "rgba(0, 0, 0, 0.48)" };
const iosCss =
  header("iOS tokens") +
  block(':root, [data-theme="light"]', { ...iosVars("light"), ...glass("light"), ...iosStatic }) +
  block('[data-theme="dark"]', { ...iosVars("dark"), ...glass("dark") }) +
  `@media (prefers-color-scheme: dark) {\n${block(':root:not([data-theme="light"])', { ...iosVars("dark"), ...glass("dark") }).replace(/^/gm, "  ")}}\n`;

mkdirSync(join(root, "packages/tokens"), { recursive: true });
writeFileSync(join(root, "packages/tokens/web.css"), webCss);
writeFileSync(join(root, "packages/tokens/ios.css"), iosCss);

// ---------- DTCG JSON + Figma (Tokens Studio) ----------
const nest = (obj, path, val) => { let o = obj; path.forEach((p, i) => { if (i === path.length - 1) o[p] = val; else o = o[p] ??= {}; }); };
const dtcg = { web: { light: {}, dark: {} }, ios: { light: {}, dark: {} } };
const isColor = (v) => /^#|^rgba?\(/.test(v);
for (const [k, v] of Object.entries(light)) {
  const path = k.slice(5).split("-");
  const type = k.startsWith("--ds-shadow") ? "shadow" : isColor(v) ? "color" : "other";
  nest(dtcg.web.light, path, { $type: type, $value: v, ...(desc[k] ? { $description: desc[k] } : {}) });
  if (dark[k]) nest(dtcg.web.dark, path, { $type: type, $value: dark[k] });
}
const webCore = {};
for (const [k, v] of Object.entries(webStatic)) nest(webCore, k.slice(5).split("-"), { $type: /space|radius|border-width/.test(k) ? "dimension" : /font/.test(k) ? "typography" : /duration/.test(k) ? "duration" : "other", $value: v });
dtcg.web.core = webCore;
for (const [t, , l, d] of ios.colors) { dtcg.ios.light[t] = { $type: "color", $value: l }; dtcg.ios.dark[t] = { $type: "color", $value: d }; }
dtcg.ios.core = {
  type: Object.fromEntries(ios.type.map(([t, n, s, l, w, ew, tr]) => [t, { $type: "typography", $value: { fontFamily: "SF Pro", fontSize: `${s}px`, lineHeight: `${l}px`, fontWeight: w, letterSpacing: `${tr}px` }, $description: `${n}; emphasized weight ${ew}` }])),
  space: Object.fromEntries(ios.space.map(([k, v]) => [k, { $type: "dimension", $value: `${v}px` }])),
  radius: Object.fromEntries(ios.radius.map(([k, v]) => [k, { $type: "dimension", $value: `${v}px` }])),
};
writeFileSync(join(root, "packages/tokens/tokens.json"), JSON.stringify(dtcg, null, 2));

// Tokens Studio for Figma: one set per platform/mode, importable as Figma variables.
const studio = { "web/light": dtcg.web.light, "web/dark": dtcg.web.dark, "web/core": webCore, "ios/light": dtcg.ios.light, "ios/dark": dtcg.ios.dark, "ios/core": dtcg.ios.core,
  $themes: [], $metadata: { tokenSetOrder: ["web/core", "web/light", "web/dark", "ios/core", "ios/light", "ios/dark"] } };
writeFileSync(join(root, "packages/tokens/figma-tokens-studio.json"), JSON.stringify(studio, null, 2).replace(/"\$type"/g, '"type"').replace(/"\$value"/g, '"value"').replace(/"\$description"/g, '"description"'));

// ---------- docs data ----------
const webColors = Object.keys(light).filter((k) => !k.startsWith("--ds-shadow") && isColor(light[k])).map((k) => [k, light[k], dark[k] || "", desc[k] || ""]);
const docs = {
  web: {
    colors: webColors,
    shadows: Object.keys(light).filter((k) => /^--ds-shadow-(raised|overlay|overflow)$/.test(k)).map((k) => [k, light[k], dark[k], desc[k] || ""]),
    elevation: Object.keys(light).filter((k) => /^--ds-surface/.test(k)).map((k) => [k, light[k], dark[k], desc[k] || ""]),
    spacing: Object.entries(spacing).filter(([k]) => !/negative/.test(k)),
    radius: Object.entries(shape),
    type: Object.entries(typography).filter(([k]) => /font-(heading|body|metric|code)/.test(k)),
    motion: Object.entries(motionPick),
  },
  ios,
};
writeFileSync(join(root, "assets/js/tokens-data.js"), `// Generated by scripts/build-tokens.mjs\nwindow.TOKENS = ${JSON.stringify(docs)};\n`);

// ---------- bundles ----------
const cat = (...f) => f.map((p) => readFileSync(join(root, p), "utf8")).join("\n");
try {
  mkdirSync(join(root, "dist"), { recursive: true });
  writeFileSync(join(root, "dist/sutra-web.css"), cat("packages/tokens/web.css", "packages/web/components.css"));
  writeFileSync(join(root, "dist/sutra-ios.css"), cat("packages/tokens/ios.css", "packages/ios/components.css"));
  writeFileSync(join(root, "dist/sutra.js"), cat("packages/sutra.js"));
} catch (e) { console.warn("Component CSS not found yet; bundles skipped."); }

console.log(`web colours ${webColors.length}, ios colours ${ios.colors.length}, total css vars ${Object.keys(light).length + Object.keys(webStatic).length}`);
