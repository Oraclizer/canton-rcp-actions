// Repository health checks: required files, links, pictures, and facts that
// several files state at once. The settings are in .github/repository-health.json.
//
// Usage: node .github/scripts/verify-repository-health.mjs
//
// Needs Node.js 20 or later and no packages.

import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { dirname, extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const failures = [];
const fail = (text) => failures.push(text);

const read = (path) => readFileSync(resolve(root, path), "utf8");
const isFile = (path) => {
  try {
    return statSync(resolve(root, path)).isFile();
  } catch {
    return false;
  }
};

const settingsPath = ".github/repository-health.json";
if (!isFile(settingsPath)) {
  console.error(`missing ${settingsPath}`);
  process.exit(2);
}
const settings = JSON.parse(read(settingsPath));

// Tracked files plus new files that are not ignored.
let files;
try {
  const output = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
    cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  });
  files = [...new Set(output.split("\0").filter(Boolean))].filter(isFile).sort();
} catch {
  console.error("the check needs a Git checkout");
  process.exit(2);
}
const fileSet = new Set(files);

// Required files.
const pictures = [settings.banner.name, ...settings.diagrams]
  .flatMap((name) => ["", "-medium", "-mobile"].map((suffix) => `docs/assets/${name}${suffix}.svg`));
const required = [
  "LICENSE",
  "README.md",
  "CHANGELOG.md",
  "CONTRIBUTING.md",
  "CODE_OF_CONDUCT.md",
  "DISCLAIMER.md",
  "GOVERNANCE.md",
  "SECURITY.md",
  "SUPPORT.md",
  ".github/CODEOWNERS",
  ".github/PULL_REQUEST_TEMPLATE.md",
  ".github/ISSUE_TEMPLATE/config.yml",
  ".github/ISSUE_TEMPLATE/design.yml",
  ".github/ISSUE_TEMPLATE/documentation.yml",
  ".github/workflows/ci.yml",
  ...pictures,
  ...settings.documents,
];
for (const path of required) {
  if (!fileSet.has(path)) fail(`missing required file: ${path}`);
}

// Encoding, line endings, credentials and unfinished text. The last is checked
// in documents only. A note in code that waits for work is allowed.
const placeholders = /\bTBD\b|\bTODO\b|\bFIXME\b/;
const credentials =
  /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{36,}\b|\bAKIA[0-9A-Z]{16}\b/;
const char = (code) => String.fromCodePoint(code);

for (const path of files) {
  const bytes = readFileSync(resolve(root, path));
  if (bytes.includes(0)) continue; // a picture or another binary file
  const extension = extname(path).toLowerCase();
  const text = bytes.toString("utf8");
  if (text.charCodeAt(0) === 0xfeff) fail(`UTF-8 BOM is not allowed: ${path}`);
  if (text.includes(char(0xfffd))) fail(`Unicode replacement character: ${path}`);
  if (text.includes("\r\n")) fail(`CRLF line ending (the repository stores LF): ${path}`);
  // In SVG files only text nodes are prose; path data and attributes are not.
  const prose = extension === ".svg" ? text.replace(/<[^>]*>/g, (tag) => tag.replace(/[^\n]/g, " ")) : text;
  prose.split("\n").forEach((line, index) => {
    const where = `${path}:${index + 1}`;
    if (credentials.test(line)) fail(`possible credential: ${where}`);
    if (extension === ".md" && placeholders.test(line)) fail(`unfinished text: ${where}`);
  });
}

// Links and anchors.
function anchorsFor(path) {
  const counts = new Map();
  const anchors = new Set();
  for (const line of read(path).replace(/```[\s\S]*?```/g, "").split("\n")) {
    const match = /^(#{1,6})\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const base = match[2]
      .replace(/<[^>]*>/g, "")
      .replace(/\[([^\]]*)]\([^)]*\)/g, "$1")
      .replace(/[`*~]/g, "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, "")
      .trim()
      .replace(/\s/g, "-");
    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    anchors.add(seen === 0 ? base : `${base}-${seen}`);
  }
  return anchors;
}
const anchorCache = new Map();
for (const path of files.filter((file) => extname(file).toLowerCase() === ".md")) {
  const text = read(path).replace(/```[\s\S]*?```/g, "");
  const targets = [
    ...[...text.matchAll(/!?\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((match) => match[1]),
    ...[...text.matchAll(/\b(?:src|srcset|href)="([^"]+)"/g)].map((match) => match[1]),
  ];
  for (const target of targets) {
    if (/^(?:https?:|mailto:)/i.test(target)) continue;
    const [rawPath, fragment = ""] = target.split("#", 2);
    const reached = rawPath
      ? relative(root, resolve(root, dirname(path), decodeURIComponent(rawPath))).replaceAll("\\", "/")
      : path;
    const label = `${path} -> ${target}`;
    if (reached.startsWith("..")) {
      fail(`link leaves the repository: ${label}`);
      continue;
    }
    if (!fileSet.has(reached) && !files.some((file) => file.startsWith(`${reached.replace(/\/$/, "")}/`))) {
      fail(`missing link target: ${label}`);
      continue;
    }
    if (fragment && extname(reached).toLowerCase() === ".md") {
      if (!anchorCache.has(reached)) anchorCache.set(reached, anchorsFor(reached));
      if (!anchorCache.get(reached).has(decodeURIComponent(fragment).toLowerCase())) {
        fail(`missing heading anchor: ${label}`);
      }
    }
  }
}

// README structure.
const readme = isFile("README.md") ? read("README.md") : "";
let position = -1;
for (const heading of settings.readme) {
  const found = readme.indexOf(`\n${heading}\n`);
  if (found < 0) fail(`README is missing: ${heading}`);
  else if (found < position) fail(`README section is out of order: ${heading}`);
  position = Math.max(position, found);
}
for (const phrase of ["Unaudited", "Not for production"]) {
  if (!readme.slice(0, 4000).toLowerCase().includes(phrase.toLowerCase())) {
    fail(`README must say near the top: ${phrase}`);
  }
}

// Pictures. Every picture comes in three widths, chosen by the width of the
// README column that GitHub gives it: a phone file below a 440px column, a
// medium file below 680px and a desktop file above. The media queries write
// those column widths as window widths. A diagram shows the medium file on an
// upright tablet, where the phone file would be too tall. Each canvas is wider
// than the widest column it serves, so GitHub never enlarges a picture.
const blocks = [...readme.matchAll(/<picture>[\s\S]*?<\/picture>/g)].map((match) => match[0]);
const phone = String.raw`\(max-width: 505px\)`;
const tablet = String.raw`\(max-width: 505px\), \(min-width: 768px\) and \(max-width: 801px\)`;
function pictureNamed(name, media, width) {
  const file = `docs/assets/${name}`.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const shape = new RegExp(
    `^<picture>\\s*<source media="${media}" srcset="${file}-mobile\\.svg">\\s*` +
    `<source media="\\(max-width: 1121px\\)" srcset="${file}-medium\\.svg">\\s*` +
    `<img src="${file}\\.svg" alt="[^"]{20,}" width="${width}">\\s*</picture>$`,
  );
  return blocks.some((block) => shape.test(block));
}
if (!pictureNamed(settings.banner.name, tablet, 860)) fail("README banner must offer the phone, medium and desktop files");
for (const name of settings.diagrams) {
  if (!pictureNamed(name, phone, 900)) fail(`README diagram must offer the phone, medium and desktop files: ${name}`);
}
if (blocks.length !== 1 + settings.diagrams.length) fail(`README has ${blocks.length} pictures, expected ${1 + settings.diagrams.length}`);

const canvases = new Map([
  [`docs/assets/${settings.banner.name}.svg`, "0 0 1200 300"],
  [`docs/assets/${settings.banner.name}-medium.svg`, "0 0 960 244"],
  [`docs/assets/${settings.banner.name}-mobile.svg`, `0 0 640 ${settings.banner.mobileHeight}`],
  ...settings.diagrams.flatMap((name) => [
    [`docs/assets/${name}.svg`, "0 0 1200 "],
    [`docs/assets/${name}-medium.svg`, "0 0 820 "],
    [`docs/assets/${name}-mobile.svg`, "0 0 600 "],
  ]),
]);
for (const path of files.filter((file) => extname(file).toLowerCase() === ".svg")) {
  const text = read(path);
  for (const [name, pattern] of [
    ["a title", /<title[\s>]/], ["a description", /<desc[\s>]/], ['role="img"', /\brole="img"/],
  ]) {
    if (!pattern.test(text)) fail(`SVG needs ${name}: ${path}`);
  }
  if (/<script[\s>]|<foreignObject[\s>]|<image[\s>]|\bhref="(?:https?:)?\/\//i.test(text)) {
    fail(`SVG must be self-contained: ${path}`);
  }
  // Letters are drawn as outlines, so every device shows the same type.
  if (/<text[\s>]/.test(text)) fail(`SVG text must be drawn as outlines: ${path}`);
  const canvas = canvases.get(path);
  const viewBox = /\bviewBox="([^"]+)"/.exec(text)?.[1] ?? "";
  if (canvas && !(canvas.endsWith(" ") ? viewBox.startsWith(canvas) : viewBox === canvas)) {
    fail(`SVG canvas must be ${canvas.trim()}: ${path}`);
  }
}

// Badges state live results or facts that another file fixes.
for (const match of readme.matchAll(/actions\/workflows\/([^/)\s]+)\/badge\.svg(\?[^)\s]*)?/g)) {
  if (!isFile(`.github/workflows/${match[1]}`)) fail(`badge names a missing workflow: ${match[1]}`);
  if (match[2] !== "?branch=main") fail(`workflow badge must show the main branch: ${match[1]}`);
}
for (const { badge, file, pattern } of settings.facts) {
  const shown = new RegExp(`img\\.shields\\.io/badge/${badge}-([^-)\\s]+)-`).exec(readme)?.[1];
  const fixed = isFile(file) ? new RegExp(pattern, "m").exec(read(file))?.[1] : undefined;
  if (!fixed) fail(`${file} does not state the ${badge} version`);
  else if (shown !== fixed) fail(`README ${badge} badge says ${shown}, and ${file} says ${fixed}`);
}

// One licence statement.
const license = isFile("LICENSE") ? read("LICENSE") : "";
const shownLicense = decodeURIComponent(
  (/img\.shields\.io\/badge\/license-((?:[^-)\s]|--)+)-/.exec(readme)?.[1] ?? "").replaceAll("--", "-"),
);
if (!license.replace(/\s+/g, " ").includes(settings.license.name)) fail(`LICENSE does not name the ${settings.license.name}`);
const wantedLicense = settings.license.short;
if (shownLicense !== wantedLicense) fail(`README license badge says "${shownLicense}", expected "${wantedLicense}"`);

// Workflow rules.
for (const path of files.filter((file) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(file))) {
  const text = read(path);
  if (!/^permissions:\s*\n {2}contents: read\s*$/m.test(text)) fail(`workflow must default to contents: read: ${path}`);
  if (!/^concurrency:/m.test(text)) fail(`workflow needs concurrency: ${path}`);
  if (/\bpull_request_target\b/.test(text)) fail(`workflow must not use pull_request_target: ${path}`);
  if (/^\s+paths(?:-ignore)?:/m.test(text)) fail(`workflow must not filter by path: ${path}`);
  for (const match of text.matchAll(/^\s*(?:-\s+)?uses:\s*([^#\s]+)(.*)$/gm)) {
    if (!/@[0-9a-f]{40}$/.test(match[1]) || !/#\s*v\d/.test(match[2])) {
      fail(`action must be pinned to a full commit with a version comment: ${path}: ${match[1]}`);
    }
  }
  const checkouts = [...text.matchAll(/uses:\s*actions\/checkout@/g)].length;
  if (checkouts !== [...text.matchAll(/persist-credentials:\s*false/g)].length) {
    fail(`every checkout must set persist-credentials: false: ${path}`);
  }
  const jobs = text.split(/^jobs:\s*$/m)[1] ?? "";
  const count = [...jobs.matchAll(/^ {2}[A-Za-z0-9_-]+:\s*$/gm)].length;
  if (count === 0 || [...jobs.matchAll(/^ {4}timeout-minutes:\s*\d+/gm)].length !== count) {
    fail(`every job needs timeout-minutes: ${path}`);
  }
}

if (failures.length) {
  for (const failure of failures) console.error(failure);
  console.error(`repository health FAIL: ${failures.length} finding(s)`);
  process.exit(1);
}
console.log(`repository health PASS: ${files.length} files`);
