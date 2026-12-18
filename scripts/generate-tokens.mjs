import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tokens = JSON.parse(await readFile(path.join(root, "tokens.json"), "utf8"));
const kebab = (value) => value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const colorEntries = Object.entries(tokens.color);

const css = [
  "/* Generated from ../tokens.json. Edit the JSON source, not this file. */",
  ":root {",
  ...colorEntries.map(([name, value]) => `  --wr-color-${kebab(name)}: ${value};`),
  `  --wr-font-display: ${tokens.typography.display};`,
  `  --wr-font-ui: ${tokens.typography.ui};`,
  `  --wr-font-source: ${tokens.typography.sourceId};`,
  `  --wr-sidebar-width: ${tokens.layout.sidebar}px;`,
  `  --wr-topbar-height: ${tokens.layout.topbar}px;`,
  `  --wr-content-gutter: ${tokens.layout.contentGutter}px;`,
  `  --wr-content-max: ${tokens.layout.contentMax}px;`,
  `  --wr-border-width: ${tokens.border.width}px;`,
  `  --wr-focus-width: ${tokens.border.focusWidth}px;`,
  `  --wr-radius-control: ${tokens.radius.control}px;`,
  `  --wr-radius-surface: ${tokens.radius.surface}px;`,
  `  --wr-radius-pill: ${tokens.radius.pill}px;`,
  `  --wr-shadow-popover: ${tokens.shadow.popover};`,
  `  --wr-shadow-focus: ${tokens.shadow.focus};`,
  ...tokens.spacing.scale.map((value, index) => `  --wr-space-${index + 1}: ${value}px;`),
  "}",
  "@theme inline {",
  ...colorEntries.map(([name]) => `  --color-${kebab(name)}: var(--wr-color-${kebab(name)});`),
  "  --font-display: var(--wr-font-display);",
  "  --font-ui: var(--wr-font-ui);",
  "  --font-source: var(--wr-font-source);",
  "  --container-content: var(--wr-content-max);",
  ...tokens.spacing.scale.map((_, index) => `  --spacing-wr-${index + 1}: var(--wr-space-${index + 1});`),
  "  --radius-control: var(--wr-radius-control);",
  "  --radius-surface: var(--wr-radius-surface);",
  "  --radius-pill: var(--wr-radius-pill);",
  "  --shadow-popover: var(--wr-shadow-popover);",
  "  --shadow-focus: var(--wr-shadow-focus);",
  "}",
  "",
].join("\n");

await writeFile(path.join(root, "app/tokens.generated.css"), css, "utf8");
