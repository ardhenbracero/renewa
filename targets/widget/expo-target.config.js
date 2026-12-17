// Renewa widget (SwiftUI / WidgetKit), linked into the iOS build by the
// @bacons/apple-targets config plugin during prebuild (EAS does this for us).
// Not available in Expo Go: test with the development build.
const fs = require("fs");
const path = require("path");

// Service logos rendered by scripts/build-widget-logos.js, added to the
// widget's asset catalog as "logo_<catalog id>"
const logoDir = path.join(__dirname, "../../assets/widget-logos");
const images = Object.fromEntries(
  (fs.existsSync(logoDir) ? fs.readdirSync(logoDir) : [])
    .filter((f) => f.endsWith(".png"))
    .map((f) => [`logo_${path.basename(f, ".png")}`, `../../assets/widget-logos/${f}`]),
);

/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: "widget",
  name: "RenewaWidget",
  displayName: "Renewa",
  icon: "../../assets/images/icon.png",
  bundleIdentifier: ".widget",
  // containerBackground and privacySensitive need iOS 17
  deploymentTarget: "17.0",
  images,
  colors: {
    $accent: { color: "#3F7D1C", darkColor: "#9EE770" },
    $widgetBackground: { color: "#FFFFFF", darkColor: "#1C1C1E" },
  },
  entitlements: {
    // Same App Group as the app (app.json), so both see the shared data
    "com.apple.security.application-groups":
      config.ios.entitlements["com.apple.security.application-groups"],
  },
});
