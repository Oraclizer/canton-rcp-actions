// Checks that the documents, the packages and the tests of this repository
// agree:
//
// - docs/conformance.md names every test of the suite, no document or script
//   names a test that does not exist, and README.md gives the number of tests;
// - every file that states the version of the Daml SDK states the same one;
// - the three packages have one version, and the files that they depend on, the
//   workspace file and daml/package-ids.lock follow it;
// - CITATION.cff cites the newest release in CHANGELOG.md;
// - once .github/specification.json holds the address of the proposal, the
//   source of the interface package is the code that the proposal shows.
//
// Given the output directory of scripts/build-and-test.sh, it also checks that
// every test of the suite ran and passed, and that the tests use every template
// of the registry and every choice on it. Given a version tag, it also checks
// that the tag names the newest release and the version of the packages.
//
// Usage: node .github/scripts/verify-conformance.mjs [--tag <tag>] [output directory]
//
// Needs Node.js 20 or later and no packages.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values: { tag }, positionals: [output] } = parseArgs({
  options: { tag: { type: "string" } }, allowPositionals: true,
});
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const failures = [];
const fail = (text) => failures.push(text);
const read = (path) => readFileSync(join(root, path), "utf8");
const filesIn = (folder, extension) => readdirSync(join(root, folder), { recursive: true })
  .filter((name) => name.endsWith(extension))
  .map((name) => `${folder}/${name.replaceAll("\\", "/")}`)
  .sort();

// The tests, each with the file that declares it.
const suite = "daml/rcp-actions-conformance";
const tests = new Map();
for (const file of filesIn(`${suite}/daml`, ".daml")) {
  for (const [, name] of read(file).matchAll(/^(test_\w+)\s*:/gm)) {
    if (tests.has(name)) fail(`two tests have the name ${name}: in ${tests.get(name)} and in ${file}`);
    tests.set(name, file);
  }
}
if (tests.size === 0) fail(`no tests found in ${suite}`);

// The tests that documents and scripts name.
const documents = ["README.md", "CONTRIBUTING.md", ...filesIn("docs", ".md")];
const scripts = filesIn("scripts", ".sh");
const namedIn = (path) => new Set(read(path).match(/\btest_\w+/g));
for (const path of [...documents, ...scripts]) {
  for (const name of namedIn(path)) if (!tests.has(name)) fail(`${path} names a test that does not exist: ${name}`);
}
const inTable = namedIn("docs/conformance.md");
for (const name of tests.keys()) if (!inTable.has(name)) fail(`docs/conformance.md does not name ${name}`);

const stated = /\bsuite\s+has\s+(\d+)\s+tests\b/.exec(read("README.md"))?.[1];
if (Number(stated) !== tests.size) {
  fail(`README.md needs the words "suite has ${tests.size} tests", and it says ${stated ?? "no number"}`);
}

// The selection for Canton has a test from every module.
const onCanton = [...namedIn("scripts/test-on-canton.sh")].map((name) => tests.get(name));
for (const file of new Set(tests.values())) {
  if (!onCanton.includes(file)) fail(`scripts/test-on-canton.sh runs no test of ${file}`);
}

// The packages of the workspace, with their versions and dependencies.
const packages = new Map();
for (const [, name] of read("multi-package.yaml").matchAll(/^ *- \.\/daml\/(\S+)$/gm)) {
  const manifest = read(`daml/${name}/daml.yaml`);
  packages.set(name, {
    version: /^version: *(\S+)$/m.exec(manifest)?.[1],
    dependencies: [...manifest.matchAll(/^ *- (\S+\.dar)$/gm)].map((match) => match[1]),
  });
}
for (const name of readdirSync(join(root, "daml"))) {
  const isPackage = existsSync(join(root, "daml", name, "daml.yaml"));
  if (isPackage && !packages.has(name)) fail(`multi-package.yaml does not list daml/${name}`);
}
const versions = [...packages].map(([name, { version }]) => `${name} ${version}`);
if (new Set([...packages.values()].map(({ version }) => version)).size !== 1) {
  fail(`the packages have different versions: ${versions.join(", ")}`);
}

// A package depends on files that the scripts fetch or that the build makes.
const available = new Set([
  ...[...read("scripts/fetch-token-standard.sh").matchAll(/^fetch [0-9a-f]{64} (\S+)$/gm)]
    .map(([, file]) => `../.dars/${file}`),
  ...[...packages].map(([name, { version }]) => `../${name}/.daml/dist/${name}-${version}.dar`),
]);
for (const [name, { dependencies }] of packages) {
  for (const path of dependencies) {
    if (!available.has(path)) fail(`daml/${name}/daml.yaml depends on a file that is neither fetched nor built: ${path}`);
  }
}

// The lock file has one line for each name and version, and one for each package.
const locked = new Set();
for (const line of read("daml/package-ids.lock").split("\n")) {
  if (line === "" || line.startsWith("#")) continue;
  const entry = /^(\S+ \S+) [0-9a-f]{64}$/.exec(line)?.[1];
  if (!entry) fail(`daml/package-ids.lock has a line other than "<name> <version> <package id>": ${line}`);
  else if (locked.has(entry)) fail(`daml/package-ids.lock has two lines for ${entry}`);
  locked.add(entry);
}
for (const entry of versions) if (!locked.has(entry)) fail(`daml/package-ids.lock has no line for ${entry}`);

// The version of the Daml SDK.
const manifests = [...packages.keys()].map((name) => `daml/${name}/daml.yaml`);
const sdk = new Map();
for (const path of [...manifests, ...documents, ...scripts, ...filesIn(".github/workflows", ".yml")]) {
  const text = read(path);
  if (manifests.includes(path) && !/^sdk-version: *\d/m.test(text)) fail(`${path} states no SDK version`);
  for (const [, version] of text.matchAll(
    /(?:\bsdk-version:|\bDaml\s+SDK(?:\s+version)?|\bdpm\s+install|\bbadge\/daml-|\bDAML_SDK_VERSION:)\s*(\d+\.\d+\.\d+)/g,
  )) sdk.set(version, new Set([...(sdk.get(version) ?? []), path]));
}
if (sdk.size > 1) {
  fail(`the version of the Daml SDK differs: ${[...sdk].map(([version, files]) => `${version} in ${[...files].join(", ")}`).join("; ")}`);
}

// The newest release.
const heading = /^## \[(?!Unreleased\]).*$/m.exec(read("CHANGELOG.md"))?.[0];
const [, released, date] = /^## \[(\d+\.\d+\.\d+(?:-[\w.]+)?)\] - (\d{4}-\d{2}-\d{2})$/.exec(heading) ?? [];
const citation = read("CITATION.cff");
const cited = (key) => new RegExp(`^${key}: "?([^"\\n]+)"?$`, "m").exec(citation)?.[1];
if (!released) {
  fail(`the newest release in CHANGELOG.md needs a heading like "## [1.2.3] - 2026-01-31": ${heading}`);
} else if (cited("version") !== released || cited("date-released") !== date) {
  fail(`the newest release in CHANGELOG.md is ${released} of ${date}, and CITATION.cff cites ${cited("version")} of ${cited("date-released")}`);
}
if (tag !== undefined) {
  if (tag !== `v${released}`) fail(`the tag ${tag} is not that of the newest release in CHANGELOG.md, ${released}`);
  const base = tag.replace(/^v/, "").replace(/-.*$/, "");
  for (const [name, { version }] of packages) {
    if (version !== base) fail(`the tag ${tag} needs packages of version ${base}, and ${name} has ${version}`);
  }
}

// The interface section of the proposal. Its address holds a full commit, so
// that a later edit of the proposal does not change the result.
async function proposalAt(url) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      if (attempt === 3) throw new Error(`cannot read ${url}: ${error.cause?.message ?? error.message}`);
      await new Promise((done) => setTimeout(done, 2000 * attempt));
    }
  }
}
const specification = ".github/specification.json";
const address = existsSync(join(root, specification)) ? JSON.parse(read(specification)).url : undefined;
if (address && !/\/[0-9a-f]{40}\//.test(address)) {
  fail(`the address in ${specification} needs a full commit: ${address}`);
} else if (address) {
  const source = "daml/splice-api-token-regulatory-v1/daml/Splice/Api/Token/Regulatory/V1.daml";
  const tidy = (text) => text.replace(/[ \t\r]+$/gm, "").trim();
  try {
    const code = tidy(read(source));
    const blocks = [...tidy(await proposalAt(address)).matchAll(/^(`{3,})[^\n`]*\n([\s\S]*?)^\1$/gm)]
      .map((match) => tidy(match[2]));
    // The file starts with comments of its own, and the rest is the proposal's.
    const same = blocks.some((block) => block !== "" && code.endsWith(block) &&
      code.slice(0, -block.length).split("\n").every((line) => line === "" || line.startsWith("--")));
    if (!same) fail(`${source} is not the code that the proposal shows: ${address}`);
  } catch (error) {
    fail(error.message);
  }
}

// The tests that ran.
let result = "";
if (output !== undefined) {
  try {
    const log = readFileSync(join(output, "test.log"), "utf8");
    const passed = new Set([...log.matchAll(/^(daml\/\S+):(test_\w+): ok, /gm)]
      .map(([, file, name]) => `${suite}/${file} ${name}`));
    const missing = [...tests].filter(([name, file]) => !passed.has(`${file} ${name}`));
    if (missing.length) fail(`${missing.length} tests did not run or did not pass: ${missing.map(([name]) => name).join(", ")}`);
    const { templates, choices } = checkUse(readFileSync(join(output, "coverage.bin")));
    result = `; all of them passed, and they use ${templates} templates and ${choices} choices`;
  } catch (error) {
    fail(error.message);
  }
}

// Checks what the tests used, from the record that `dpm test --save-coverage`
// writes. The summary that dpm prints does not count the choices of an interface
// that another package defines, so this reads the record itself.
function checkUse(record) {
  // Choices that no test needs to use. Every template has the choice Archive.
  // The registry does not use it on these three, and no requirement is about it.
  const exempt = new Set([
    "rcp-actions-registry:RcpActions.Registry.EnforcementRules:EnforcementRules:Archive",
    "rcp-actions-registry:RcpActions.Registry.EnforcementRules:PendingInstruction:Archive",
    "rcp-actions-registry:RcpActions.Registry.TokenRules:TokenRules:Archive",
  ]);

  // The record is a Protocol Buffers message of strings and further messages.
  const all = (message, wanted) => {
    const found = [];
    let at = 0;
    const number = () => {
      for (let value = 0, factor = 1; ; factor *= 128) {
        const byte = message[at++];
        value += (byte & 127) * factor;
        if (!(byte & 128)) return value;
      }
    };
    while (at < message.length) {
      const key = number();
      const end = number() + at;
      if ((key & 7) !== 2 || end > message.length) throw new Error("coverage.bin has a form that this script cannot read");
      if (key >> 3 === wanted) found.push(message.subarray(at, end));
      at = end;
    }
    return found;
  };
  const one = (message, wanted) => all(message, wanted)[0] ?? Buffer.alloc(0);
  // <package name>:<module>:<template or interface>
  const nameOf = (identifier) => `${one(one(one(identifier, 2), 2), 2)}:${one(identifier, 1)}`;
  const choicesOf = (field) => all(record, field)
    .map((entry) => [nameOf(one(entry, 1)), all(one(entry, 2), 1).map(String)]);

  const templates = choicesOf(1);
  const interfaces = choicesOf(2);
  // The record gives an implemented interface the module of the template, so
  // interfaces are compared by the last part of their names.
  const last = (name) => name.slice(name.lastIndexOf(":") + 1);
  const implemented = all(record, 3).map((entry) => [nameOf(one(entry, 1)), last(nameOf(one(entry, 2)))]);
  const created = new Set(all(record, 4).map((entry) => nameOf(one(entry, 1))));
  const exercised = new Set(all(record, 5)
    .flatMap((entry) => all(entry, 2).map((use) => `${nameOf(one(use, 1))}:${one(entry, 1)}`)));

  if (templates.length === 0) throw new Error("coverage.bin has no templates");
  for (const [name] of templates) if (!created.has(name)) fail(`no test creates ${name}`);
  for (const [name] of interfaces) {
    if (name.startsWith("splice-api-token-regulatory-v1:") && !implemented.some(([, other]) => other === last(name))) {
      fail(`no template implements ${name}`);
    }
  }
  const choices = new Set([
    ...templates.flatMap(([name, own]) => own.map((choice) => `${name}:${choice}`)),
    ...implemented.flatMap(([name, other]) => interfaces.filter(([known]) => last(known) === other)
      .flatMap(([, own]) => own.map((choice) => `${name}:${choice}`))),
  ]);
  for (const choice of choices) if (!exercised.has(choice) && !exempt.has(choice)) fail(`no test exercises ${choice}`);
  for (const choice of exempt) {
    if (exercised.has(choice) || !choices.has(choice)) fail(`verify-conformance.mjs need not exempt ${choice} any more`);
  }
  return { templates: templates.length, choices: choices.size - exempt.size };
}

if (failures.length) {
  for (const failure of failures) console.error(failure);
  console.error(`conformance FAIL: ${failures.length} finding(s)`);
  process.exitCode = 1;
} else {
  console.log(`conformance PASS: ${tests.size} tests${result}`);
}
