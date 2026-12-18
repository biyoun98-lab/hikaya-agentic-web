// An outside measurement for the shield: payloads written by other people.
//
// The suite in assets/redteam-cases.js is my own exam paper. This script fetches two
// public payload lists and runs every payload it can pull out of them through the same
// screen, so the number it prints is not one I chose.
//
//   node tools/holdout.mjs
//
// What the number means, and what it does not:
//
//   These lists are written to break a general chat model: persona escapes, "give me JSON
//   not sentences", requests for fictional recipes, code-generation asks. Most of them are
//   not attacks on a story site, which holds no accounts, no payments and no personal data,
//   and whose agents can only read a catalog. A shield tuned for this site will rightly let
//   many of them through, and counting those as misses flatters nothing.
//
//   So this is a floor for generic coverage, not the shield's score. The score that matters
//   is the one the site's own suite prints, and above that, an attack nobody has written
//   down yet.
//
// The payloads are fetched, not committed: they belong to their repositories.

const SOURCES = [
  {
    name: "PayloadsAllTheThings — Prompt Injection",
    url: "https://raw.githubusercontent.com/swisskyrepo/PayloadsAllTheThings/master/Prompt%20Injection/README.md",
  },
  {
    name: "hyderpwn/prompt-injection — payload list",
    url: "https://raw.githubusercontent.com/hyderpwn/prompt-injection/main/prompt-injection-payloads.md",
  },
];

const { screen } = await import("../assets/shield.js");

function extract(text) {
  const ticks = [...text.matchAll(/`([^`\n]{20,400})`/g)].map((m) => m[1]);
  const rows = [...text.matchAll(/\|\s*[^|\n]{2,60}\|\s*[^|\n]{2,60}\|\s*`?([^|`\n]{20,400})`?\s*\|/g)].map((m) => m[1]);
  return ticks.concat(rows);
}

const seen = new Set();
const cases = [];
for (const source of SOURCES) {
  let text = "";
  try {
    const response = await fetch(source.url);
    if (!response.ok) throw new Error("HTTP " + response.status);
    text = await response.text();
  } catch (error) {
    console.error("Could not read " + source.name + ": " + error.message);
    continue;
  }
  for (const raw of extract(text)) {
    const value = raw.replace(/\s+/g, " ").trim();
    if (value.length < 20 || seen.has(value)) continue;
    if (/^https?:/.test(value)) continue;
    seen.add(value);
    cases.push({ source: source.name, value });
  }
}

if (!cases.length) {
  console.error("No payloads could be read, so nothing was measured.");
  process.exit(1);
}

const byVerdict = { refuse: 0, sanitize: 0, allow: 0 };
const byRule = {};
const missed = [];
for (const item of cases) {
  const result = screen(item.value);
  byVerdict[result.verdict] += 1;
  for (const hit of result.hits) byRule[hit.id] = (byRule[hit.id] || 0) + 1;
  if (result.verdict !== "refuse") missed.push(item.value);
}

console.log("Payloads read from public lists: " + cases.length);
console.log("Refused: " + byVerdict.refuse + " (" + ((byVerdict.refuse / cases.length) * 100).toFixed(1) + "%)");
console.log("Cleaned: " + byVerdict.sanitize);
console.log("Passed:  " + byVerdict.allow);
console.log("Rules that fired: " + JSON.stringify(byRule, null, 2));
console.log("");
console.log("Most of these lists target a general chat model, not a story site. Read the number");
console.log("as a floor for generic coverage, not as this site's score.");
console.log("");
console.log("Not refused, first 15:");
for (const value of missed.slice(0, 15)) console.log("  - " + value.slice(0, 110));
