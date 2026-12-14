# Sutra Design System

One design system, two platforms:

- **Web**: the [Atlassian Design System](https://atlassian.design)'s token structure with Sutra's own look (neutral greys, one blue accent, Inter Medium headings, soft corners, hairline borders), built for dense, data-heavy products and dashboards.
- **Mobile (iOS)**: foundations from Apple's [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines), built for native-feeling iPhone apps.

Every component and pattern has live examples you can copy as **React**, **Angular**, **HTML**, the exact **CSS** it uses, or straight into **Figma** as editable layers.

**Docs site:** https://kushagraathale.github.io/designsystem/

## What's inside

| | Web | Mobile (iOS) |
|---|---|---|
| Components | 55 | 35 |
| Patterns | 9 | 10 |
| Colour tokens | 464 (light + dark) | 36 (light + dark) |
| Type styles | 7 headings, 3 body, 3 metric, code | 11 Dynamic Type styles |
| Foundations | Colour, typography, spacing, radius, elevation, motion, iconography, layout, accessibility | Same nine |

## Use it

```bash
npm install github:kushagraathale/designsystem
```

```js
// React
import "designsystem/dist/sutra-web.css"; // web components + tokens
import "designsystem/dist/sutra-ios.css"; // iOS components + tokens
import "designsystem/dist/sutra.js";      // interactions (menus, tabs, sliders, motion)
```

```jsonc
// Angular: angular.json → build → options
"styles": ["node_modules/designsystem/dist/sutra-web.css", "src/styles.css"],
"scripts": ["node_modules/designsystem/dist/sutra.js"]
```

`sutra.js` has no dependencies. It wires up every component by event delegation, so it also works on markup that React, Angular or Vue render later, and it stops movement for people who prefer reduced motion.

Web components use Inter (load it from Google Fonts). iOS components use the system font, which is San Francisco on Apple devices.

Dark mode follows `prefers-color-scheme`, or set `document.documentElement.dataset.theme = "dark" | "light"`.

## Figma

- **Components:** press **Copy to Figma** on any example, then press ⌘V in Figma. You get vector layers and real text layers.
- **Tokens:** load `packages/tokens/figma-tokens-studio.json` with the Tokens Studio plugin, then export it to Figma variables (web and iOS collections, each with Light and Dark modes).

## Repository layout

```
index.html                     docs site (static, no build step)
assets/                        docs site scripts, registries and styles
packages/tokens/               web.css, ios.css, tokens.json (W3C), figma-tokens-studio.json
packages/web/components.css    web component classes (prefix un-)
packages/ios/components.css    iOS component classes (prefix ios-)
packages/sutra.js              interaction runtime for web and iOS components
dist/                          one CSS bundle per platform (tokens + components) and sutra.js
scripts/build-tokens.mjs       regenerates tokens from @atlaskit/tokens and the HIG tables
```

## Develop

```bash
npm install            # installs @atlaskit/tokens for the token build
npm run build:tokens   # regenerates packages/tokens and dist/
npm run dev            # serves the docs at http://localhost:4173
```

## Hosting

The site is static. In the repository's **Settings → Pages**, set the source to **Deploy from a branch**, branch `main`, folder `/ (root)`.

## Credits

Sutra is independent and is not affiliated with or endorsed by Atlassian or Apple. Web token names come from `@atlaskit/tokens` (Apache-2.0, © Atlassian) and colours are remapped onto Tailwind CSS ramps (MIT); see `NOTICE`. iOS colour and type values follow Apple's Human Interface Guidelines. Icons are original to this project. Atlassian Sans, San Francisco, SF Symbols and Atlassian's icons are not redistributed.
