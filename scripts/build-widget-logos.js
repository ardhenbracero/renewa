/* eslint-disable */
// Renders the catalog's image logos to PNG for the iOS widget, which can't
// draw SVG. Output: assets/widget-logos/<id>.png (the logo only, on a
// transparent background; the widget draws the round tile behind it, like
// ServiceLogo in components/service-icon.tsx). "text" logos need no image.
//
// Re-run after changing the catalog (build-service-catalog.js):
//   node scripts/build-widget-logos.js
// targets/widget/expo-target.config.js picks up every PNG in the folder.

const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");

const root = path.join(__dirname, "..");
const catalogFile = path.join(root, "src/constants/service-catalog.ts");
const outDir = path.join(root, "assets/widget-logos");
const SIZE = 96; // px; enough for a ~26pt tile at 3x

// The generated catalog is JSON inside a TS file
const src = fs.readFileSync(catalogFile, "utf8");
const start = src.indexOf("[", src.indexOf("=", src.indexOf("SERVICE_CATALOG")));
const end = src.indexOf("\n];", start) + 2;
const catalog = JSON.parse(src.slice(start, end));

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

let count = 0;
for (const service of catalog) {
  const { logo } = service;
  let svg;
  if (logo.kind === "glyph") {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${logo.path}" fill="#FFFFFF"/></svg>`;
  } else if (logo.kind === "svg") {
    svg = logo.xml;
  } else {
    continue;
  }
  const png = new Resvg(svg, { fitTo: { mode: "width", value: SIZE } })
    .render()
    .asPng();
  fs.writeFileSync(path.join(outDir, `${service.id}.png`), png);
  count++;
}
console.log(`Wrote ${count} widget logos to assets/widget-logos/`);
