// Builds every token artifact from two sources:
//   Web    -> @atlaskit/tokens (Apache-2.0), the Atlassian Design System's own published values
//   Mobile -> Apple Human Interface Guidelines tables (iOS system colours, Dynamic Type "Large")
// Usage: ATLASKIT_TOKENS=/path/to/@atlaskit/tokens node scripts/build-tokens.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const atk = process.env.ATLASKIT_TOKENS || join(root, "node_modules/@atlaskit/tokens");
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

// Atlassian Sans is not redistributable; Inter is the open-licence stand-in (same geometric, tall x-height feel).
const FONT = `"Inter", ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Ubuntu, "Helvetica Neue", sans-serif`;
const typography = Object.fromEntries(
  Object.entries(typeRaw).map(([k, v]) => [k, v.replace(/"Atlassian Sans", ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Ubuntu, "Helvetica Neue", sans-serif/g, FONT)])
);
const motionPick = Object.fromEntries(Object.entries(motion).filter(([k]) => /^--ds-(duration|easing)-/.test(k)));

const desc = {};
for (const t of rawLight) {
  if (t.attributes?.state !== "active") continue;
  const css = "--ds-" + t.cleanName.replace(/^color\./, "").replace(/^elevation\./, "").replace(/\./g, "-");
  desc[css] = t.attributes.description || "";
}

// ---------- Apple iOS (HIG) ----------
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
  // HIG Dynamic Type, "Large (default)" column. Tracking from the HIG SF Pro tracking table.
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
  // Apple does not publish a radius scale; these are the radii its iOS components use (continuous corners).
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
const header = (s) => `/* Unison Design System - ${s}\n   Generated by scripts/build-tokens.mjs. Do not edit by hand. */\n`;

const webStatic = { ...spacing, ...shape, ...typography, ...motionPick };
const webCss =
  header("Web tokens (values from the Atlassian Design System, @atlaskit/tokens, Apache-2.0)") +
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
  header("iOS tokens (values from the Apple Human Interface Guidelines)") +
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
  writeFileSync(join(root, "dist/unison-web.css"), cat("packages/tokens/web.css", "packages/web/components.css"));
  writeFileSync(join(root, "dist/unison-ios.css"), cat("packages/tokens/ios.css", "packages/ios/components.css"));
} catch (e) { console.warn("Component CSS not found yet; bundles skipped."); }

console.log(`web colours ${webColors.length}, ios colours ${ios.colors.length}, total css vars ${Object.keys(light).length + Object.keys(webStatic).length}`);
