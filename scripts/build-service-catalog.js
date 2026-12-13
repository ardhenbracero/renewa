/* eslint-disable */
// Generates src/constants/service-catalog.ts: the list of known subscription
// services shown in Quick pick and the service picker.
//
// Logos come from two CC0 sources and are copied into the generated file, so
// the app ships only the ~60 shapes it needs (no runtime icon library):
//   - simple-icons (installed): one-color glyphs, drawn white on the brand color
//   - Iconify "logos" set: full-color logos for brands simple-icons dropped
// Brands with no free logo (Disney+, Canva...) get a lettered tile instead.
//
// Usage:
//   npm pack @iconify-json/logos && tar xzf iconify-json-logos-*.tgz
//   node scripts/build-service-catalog.js <path to extracted "package" folder>
// Edit SERVICES below, then re-run. Categories must match constants/categories.ts.

const fs = require("fs");
const path = require("path");
const si = require("simple-icons");

const iconifyDir = process.argv[2];
if (!iconifyDir) {
  console.error("Pass the extracted @iconify-json/logos package folder.");
  process.exit(1);
}
const iconify = JSON.parse(
  fs.readFileSync(path.join(iconifyDir, "icons.json"), "utf8"),
);

// [id, name, category, source]
//   { si: slug }                         simple-icons glyph (color = brand hex)
//   { logo: iconifyName, color }         Iconify full-color logo on white
//   { text, color, fg? }                 lettered tile (fg defaults to white)
// The id is what gets saved as a subscription's iconSlug. Never rename an id
// that has shipped, or saved subscriptions lose their logo.
const SERVICES = [
  // Entertainment
  ["netflix", "Netflix", "Entertainment", { si: "netflix" }],
  ["youtube", "YouTube Premium", "Entertainment", { si: "youtube" }],
  ["disneyplus", "Disney+", "Entertainment", { text: "D+", color: "#113CCF" }],
  [
    "primevideo",
    "Prime Video",
    "Entertainment",
    { text: "PV", color: "#00A8E1" },
  ],
  ["max", "HBO Max", "Entertainment", { si: "hbomax" }], // renamed back from Max in 2025; keep id "max"
  ["appletv", "Apple TV+", "Entertainment", { si: "appletv" }],
  ["crunchyroll", "Crunchyroll", "Entertainment", { si: "crunchyroll" }],
  ["paramountplus", "Paramount+", "Entertainment", { si: "paramountplus" }],
  [
    "hulu",
    "Hulu",
    "Entertainment",
    { text: "hulu", color: "#1CE783", fg: "#0B0C0F" },
  ],
  ["peacock", "Peacock", "Entertainment", { text: "P", color: "#000000" }],
  [
    "viu",
    "Viu",
    "Entertainment",
    { text: "Viu", color: "#F5B400", fg: "#111111" },
  ],
  ["iqiyi", "iQIYI", "Entertainment", { text: "iQ", color: "#00C800" }],
  ["plex", "Plex Pass", "Entertainment", { si: "plex" }],
  ["twitch", "Twitch", "Entertainment", { si: "twitch" }],
  // Philippines
  ["iwant", "iWant", "Entertainment", { text: "iW", color: "#1A2B6D" }],
  ["vivamax", "Vivamax", "Entertainment", { text: "VMX", color: "#D7141A" }],
  ["cignal", "Cignal", "Entertainment", { text: "cignal", color: "#E31E24" }],

  // Music
  ["spotify", "Spotify", "Music", { si: "spotify" }],
  ["applemusic", "Apple Music", "Music", { si: "applemusic" }],
  ["youtubemusic", "YouTube Music", "Music", { si: "youtubemusic" }],
  ["tidal", "Tidal", "Music", { si: "tidal" }],
  ["deezer", "Deezer", "Music", { si: "deezer" }],
  ["soundcloud", "SoundCloud Go+", "Music", { si: "soundcloud" }],
  ["pandora", "Pandora", "Music", { si: "pandora" }],

  // Cloud & Storage
  ["icloud", "iCloud+", "Cloud & Storage", { si: "icloud" }],
  [
    "googleone",
    "Google One",
    "Cloud & Storage",
    { logo: "google-one", color: "#4285F4" },
  ],
  ["dropbox", "Dropbox", "Cloud & Storage", { si: "dropbox" }],
  [
    "onedrive",
    "OneDrive",
    "Cloud & Storage",
    { logo: "microsoft-onedrive", color: "#0078D4" },
  ],

  // Productivity
  [
    "microsoft365",
    "Microsoft 365",
    "Productivity",
    { logo: "microsoft-icon", color: "#F25022" },
  ],
  ["canva", "Canva", "Productivity", { text: "C", color: "#00C4CC" }],
  [
    "adobe",
    "Adobe Creative Cloud",
    "Productivity",
    { logo: "adobe-icon", color: "#FA0F00" },
  ],
  ["notion", "Notion", "Productivity", { si: "notion" }],
  ["figma", "Figma", "Productivity", { si: "figma" }],
  ["evernote", "Evernote", "Productivity", { si: "evernote" }],
  ["todoist", "Todoist", "Productivity", { si: "todoist" }],
  ["grammarly", "Grammarly", "Productivity", { si: "grammarly" }],
  [
    "linkedin",
    "LinkedIn Premium",
    "Productivity",
    { logo: "linkedin-icon", color: "#0A66C2" },
  ],
  ["duolingo", "Duolingo Super", "Productivity", { si: "duolingo" }],
  ["capcut", "CapCut Pro", "Productivity", { text: "CC", color: "#000000" }],

  // AI Tools
  [
    "chatgpt",
    "ChatGPT Plus",
    "AI Tools",
    { logo: "openai-icon", color: "#10A37F" },
  ],
  ["claude", "Claude Pro", "AI Tools", { si: "claude" }],
  ["googlegemini", "Gemini Advanced", "AI Tools", { si: "googlegemini" }],
  ["perplexity", "Perplexity Pro", "AI Tools", { si: "perplexity" }],
  ["githubcopilot", "GitHub Copilot", "AI Tools", { si: "githubcopilot" }],
  ["midjourney", "Midjourney", "AI Tools", { text: "M", color: "#000000" }],

  // Gaming
  ["playstation", "PlayStation Plus", "Gaming", { si: "playstation" }],
  ["xbox", "Xbox Game Pass", "Gaming", { text: "X", color: "#107C10" }],
  [
    "nintendo",
    "Nintendo Switch Online",
    "Gaming",
    { text: "N", color: "#E60012" },
  ],
  ["steam", "Steam", "Gaming", { si: "steam" }],
  ["applearcade", "Apple Arcade", "Gaming", { si: "applearcade" }],
  ["robloxpremium", "Roblox Premium", "Gaming", { si: "roblox" }],
  ["mlbbstarlight", "Mobile Legends Starlight", "Gaming", { text: "ML", color: "#1B2B5B", fg: "#F2C14E" }],
  ["genshinwelkin", "Genshin Welkin Moon", "Gaming", { text: "GI", color: "#3B4C7A" }],
  ["pubgprimeplus", "PUBG Mobile Prime Plus", "Gaming", { text: "PUBG", color: "#F4B942", fg: "#111111" }],
  ["fortnitecrew", "Fortnite Crew", "Gaming", { si: "fortnite" }],
  ["minecraftrealms", "Minecraft Realms", "Gaming", { text: "MC", color: "#62B47A" }],
  ["googleplaypass", "Google Play Pass", "Gaming", { logo: "google-play-icon", color: "#01875F" }],
  ["eaplay", "EA Play", "Gaming", { si: "ea" }],
  ["ubisoftplus", "Ubisoft+", "Gaming", { si: "ubisoft" }],
  ["geforcenow", "GeForce NOW", "Gaming", { si: "nvidia" }],
  ["humblechoice", "Humble Choice", "Gaming", { si: "humblebundle" }],

  // Health
  ["strava", "Strava", "Health", { si: "strava" }],
  ["headspace", "Headspace", "Health", { si: "headspace" }],
  ["calm", "Calm", "Health", { text: "Calm", color: "#2A6DD6" }],
  [
    "anytimefitness",
    "Anytime Fitness",
    "Health",
    { text: "AF", color: "#6A3D9A" },
  ],
  [
    "goldsgym",
    "Gold's Gym",
    "Health",
    { text: "GG", color: "#111111", fg: "#FFD100" },
  ],
  ["befitgym", "BeFit Gym", "Health", { text: "BF", color: "#E4002B" }],
  ["gogym", "GoGym", "Health", { text: "GO", color: "#F26B21" }],

  // News & Reading
  ["audible", "Audible", "News & Reading", { si: "audible" }],
  [
    "kindleunlimited",
    "Kindle Unlimited",
    "News & Reading",
    { text: "KU", color: "#146EB4" },
  ],
  ["medium", "Medium", "News & Reading", { si: "medium" }],
  ["substack", "Substack", "News & Reading", { si: "substack" }],

  // Shopping
  [
    "amazonprime",
    "Amazon Prime",
    "Shopping",
    { text: "prime", color: "#00A8E1" },
  ],
  ["grabunlimited", "GrabUnlimited", "Shopping", { si: "grab" }],

  // Security
  ["1password", "1Password", "Security", { si: "1password" }],
  ["bitwarden", "Bitwarden", "Security", { si: "bitwarden" }],
  ["nordvpn", "NordVPN", "Security", { si: "nordvpn" }],
  ["expressvpn", "ExpressVPN", "Security", { si: "expressvpn" }],
  ["protonvpn", "Proton VPN", "Security", { si: "protonvpn" }],

  // Developer Tools
  ["github", "GitHub", "Developer Tools", { si: "github" }],

  // Communication
  ["slack", "Slack", "Communication", { logo: "slack-icon", color: "#4A154B" }],
  ["discord", "Discord Nitro", "Communication", { si: "discord" }],
  ["zoom", "Zoom", "Communication", { si: "zoom" }],
  ["x", "X Premium", "Communication", { si: "x" }],
  ["telegram", "Telegram Premium", "Communication", { si: "telegram" }],
  ["viber", "Viber Plus", "Communication", { si: "viber" }],

  // Bills & Utilities (Philippines)
  ["meralco", "Meralco", "Bills & Utilities", { text: "M", color: "#F37021" }],
  [
    "internetplan",
    "Internet Plan",
    "Bills & Utilities",
    { text: "WiFi", color: "#2563EB" },
  ],
  ["pldthome", "PLDT Home Fiber", "Bills & Utilities", { text: "PLDT", color: "#D71920" }],
  ["globeathome", "Globe At Home", "Bills & Utilities", { text: "G@H", color: "#0047BB" }],
  ["converge", "Converge", "Bills & Utilities", { text: "CV", color: "#4B2A85" }],
  ["ditohome", "DITO Home", "Bills & Utilities", { text: "DITO", color: "#E1251B" }],
  ["skyfiber", "Sky Fiber", "Bills & Utilities", { text: "SKY", color: "#0072CE" }],
  ["starlink", "Starlink", "Bills & Utilities", { text: "Star", color: "#000000" }],
  [
    "postpaidplan",
    "Postpaid Plan",
    "Bills & Utilities",
    { text: "SIM", color: "#7C3AED" },
  ],
  [
    "waterbill",
    "Water Bill",
    "Bills & Utilities",
    { text: "H₂O", color: "#0EA5E9" },
  ],

  // Insurance
  ["prulifeuk", "Pru Life UK", "Insurance", { text: "Pru", color: "#ED1B2E" }],
  [
    "sunlife",
    "Sun Life",
    "Insurance",
    { text: "SL", color: "#FFC72C", fg: "#004C6C" },
  ],
  ["fwd", "FWD Insurance", "Insurance", { text: "FWD", color: "#E87722" }],

  // Housing & Loans
  [
    "pagibig",
    "Pag-IBIG Housing Loan",
    "Housing & Loans",
    { text: "PI", color: "#0038A8" },
  ],

  // Other
  ["patreon", "Patreon", "Other", { si: "patreon" }],
];

// Old iconSlugs saved by the previous picker that now map to a catalog entry
const ALIASES = { hbomax: "max", openai: "chatgpt", youtubepremium: "youtube" };

const CATEGORIES = [
  "Entertainment",
  "Music",
  "Productivity",
  "Cloud & Storage",
  "Health",
  "AI Tools",
  "Gaming",
  "News & Reading",
  "Shopping",
  "Security",
  "Developer Tools",
  "Communication",
  "Bills & Utilities",
  "Insurance",
  "Housing & Loans",
  "Other",
];

const siBySlug = new Map(
  Object.values(si)
    .filter((x) => x && x.slug)
    .map((x) => [x.slug, x]),
);
const seen = new Set();

const entries = SERVICES.map(([id, name, category, src]) => {
  if (seen.has(id)) throw new Error(`Duplicate id: ${id}`);
  seen.add(id);
  if (!CATEGORIES.includes(category)) throw new Error(`Bad category for ${id}`);

  if (src.si) {
    const icon = siBySlug.get(src.si);
    if (!icon) throw new Error(`simple-icons has no "${src.si}"`);
    return {
      id,
      name,
      category,
      color: `#${icon.hex}`,
      logo: { kind: "glyph", path: icon.path },
    };
  }
  if (src.logo) {
    const icon = iconify.icons[src.logo];
    if (!icon) throw new Error(`Iconify logos has no "${src.logo}"`);
    const w = icon.width || iconify.width;
    const h = icon.height || iconify.height;
    const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${icon.body}</svg>`;
    return { id, name, category, color: src.color, logo: { kind: "svg", xml } };
  }
  const logo = { kind: "text", text: src.text };
  if (src.fg) logo.fg = src.fg;
  return { id, name, category, color: src.color, logo };
});

const out = `// GENERATED by scripts/build-service-catalog.js. Do not edit by hand:
// change SERVICES in that script and re-run it.
// Logo data: simple-icons (CC0) and Iconify "logos" by Gil Barbara (CC0).

export type ServiceLogo =
  | { kind: "glyph"; path: string } // 24x24 one-color path, drawn white
  | { kind: "svg"; xml: string } // full-color logo, drawn on white
  | { kind: "text"; text: string; fg?: string }; // lettered tile

export type ServiceEntry = {
  id: string; // saved as the subscription's iconSlug
  name: string;
  category: string;
  color: string; // brand color: tile background, calendar dot
  logo: ServiceLogo;
};

export const SERVICE_CATALOG: ServiceEntry[] = ${JSON.stringify(entries, null, 2)};

const byId = new Map(SERVICE_CATALOG.map((s) => [s.id, s]));
const ALIASES: Record<string, string> = ${JSON.stringify(ALIASES)};

// Case-insensitive, with aliases, so slugs saved by the old picker still resolve
export function getService(id: string | null | undefined): ServiceEntry | undefined {
  if (!id) return undefined;
  const key = id.toLowerCase();
  return byId.get(ALIASES[key] ?? key);
}
`;

const target = path.join(
  __dirname,
  "..",
  "src",
  "constants",
  "service-catalog.ts",
);
fs.writeFileSync(target, out);
console.log(
  `Wrote ${entries.length} services to ${path.relative(process.cwd(), target)}`,
);
