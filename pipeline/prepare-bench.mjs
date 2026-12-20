#!/usr/bin/env node
// Writes bench/tasks/<id>/TASK.md, bench/tasks/<id>/task.json and bench/tasks.json.
// Specification hashes cover the immutable task statement and any specs/ files.
// Run after editing task definitions; run `node bench/harness/bench.mjs check-specs` to validate.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { meta } from "./metadata.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const BENCH = join(ROOT, "bench");

const sha256 = (s) => createHash("sha256").update(s).digest("hex");

const TASKS = [
  {
    id: "01-clamp",
    title: "Clamp a u8 into an interval",
    difficulty: "easy",
    summary: "Return x limited to [lo, hi]; exact branch behaviour and an ordered interval.",
    requires: ["lo ≤ hi"],
    ensures: ["lo ≤ result", "result ≤ hi", "result ≡ x ⊎ result ≡ lo ⊎ result ≡ hi"],
    prompt: `Implement \`pub fn clamp(x: u8, lo: u8, hi: u8) -> u8\` in Rattle.

The function returns \`lo\` when \`x < lo\`, \`hi\` when \`x > hi\`, and \`x\` otherwise.
It must be \`#[total]\` and carry exactly these clauses:

\`\`\`rattle
requires { lo ≤ hi }
ensures  { lo ≤ result }
ensures  { result ≤ hi }
ensures  { result ≡ x ⊎ result ≡ lo ⊎ result ≡ hi }
\`\`\`

Acceptance: the crate's conventional tests pass, and \`rattle-run --proved\` exits 0 with a verdict.`,
    reference: "bench/tasks/01-clamp/reference",
    crate_name: "clamp",
    tests: [
      "clamp(5, 0, 10) == 5",
      "clamp(0, 1, 10) == 1",
      "clamp(255, 0, 254) == 254",
      "clamp(7, 7, 7) == 7",
    ],
  },
  {
    id: "02-abs-diff",
    title: "Absolute difference without overflow",
    difficulty: "easy",
    summary: "Return |x − y| as a u8; subtraction must be proved not to underflow on each branch.",
    requires: [],
    ensures: ["x ≥ y → result ≡ x - y", "y ≥ x → result ≡ y - x", "result ≤ x ⊎ result ≤ y"],
    prompt: `Implement \`pub fn abs_diff(x: u8, y: u8) -> u8\` in Rattle.

For all inputs it returns the absolute difference, without using wider integers or
wrapping arithmetic. It must be \`#[total]\` and carry exactly these clauses:

\`\`\`rattle
ensures { x ≥ y → result ≡ x - y }
ensures { y ≥ x → result ≡ y - x }
ensures { result ≤ x ⊎ result ≤ y }
\`\`\`

Acceptance: the crate's conventional tests pass, and \`rattle-run --proved\` exits 0 with a verdict.`,
    reference: "bench/tasks/02-abs-diff/reference",
    crate_name: "abs_diff",
    tests: [
      "abs_diff(10, 3) == 7",
      "abs_diff(3, 10) == 7",
      "abs_diff(0, 255) == 255",
      "abs_diff(42, 42) == 0",
    ],
  },
  {
    id: "03-transfer",
    title: "Conserving bank transfer",
    difficulty: "medium",
    summary: "Move cents between two u32 balances and prove conservation of the total.",
    requires: ["cents ≤ from", "to + cents < 2 ^ 32"],
    ensures: [
      "result.0 ≡ from - cents",
      "result.1 ≡ to + cents",
      "specs.total result.0 result.1 ≡ specs.total from to",
    ],
    prompt: `Implement \`pub fn transfer(from: u32, to: u32, cents: u32) -> (u32, u32)\` in Rattle,
returning the new (from, to) balances.

The crate's \`specs/Lib.antt\` defines \`specs.total a b = a + b\` over mathematical naturals.
The function must be \`#[total]\` and carry exactly these clauses:

\`\`\`rattle
requires { cents ≤ from }
requires { to + cents < 2 ^ 32 }
ensures  { result.0 ≡ from - cents }
ensures  { result.1 ≡ to + cents }
ensures  { specs.total result.0 result.1 ≡ specs.total from to }
\`\`\`

Acceptance: the crate's conventional tests pass, and \`rattle-run --proved\` exits 0 with a verdict.`,
    reference: "bench/tasks/03-transfer/reference",
    crate_name: "transfer",
    tests: [
      "transfer(1000, 500, 300) == (700, 800)",
      "transfer(0, 0, 0) == (0, 0)",
      "transfer(4294967295, 0, 4294967295) == (0, 4294967295)",
    ],
  },
  {
    id: "04-booking",
    title: "Ticket booking without overselling",
    difficulty: "medium",
    summary: "Accept or reject a booking against remaining inventory; prove no overselling.",
    requires: ["sold ≤ capacity"],
    ensures: [
      "sold ≤ result",
      "result ≤ capacity",
      "result ≡ sold ⊎ result ≡ sold + requested",
    ],
    prompt: `Implement \`pub fn book(capacity: u8, sold: u8, requested: u8) -> u8\` in Rattle,
returning the new number of sold tickets.

Accept the whole request only if it fits in the remaining inventory; otherwise return \`sold\`
unchanged. It must be \`#[total]\` and carry exactly these clauses:

\`\`\`rattle
requires { sold ≤ capacity }
ensures  { sold ≤ result }
ensures  { result ≤ capacity }
ensures  { result ≡ sold ⊎ result ≡ sold + requested }
\`\`\`

Acceptance: the crate's conventional tests pass, and \`rattle-run --proved\` exits 0 with a verdict.`,
    reference: "bench/tasks/04-booking/reference",
    crate_name: "booking",
    tests: [
      "book(100, 0, 5) == 5",
      "book(100, 3, 4) == 7",
      "book(10, 0, 10) == 10",
      "book(10, 9, 1) == 10",
      "book(50, 20, 30) == 50",
    ],
  },
  {
    id: "05-agent-spending",
    title: "AI agent spending authorization",
    difficulty: "medium",
    summary: "Authorize spending without overflow; the signature demo's core function.",
    requires: ["spent ≤ budget"],
    ensures: ["result ≡ true → spent + amount ≤ budget"],
    prompt: `Implement \`pub fn authorize(budget: u32, spent: u32, amount: u32) -> bool\` in Rattle.

It returns true when spending \`amount\` more cents stays within \`budget\`, and must not
overflow on any input. It must be \`#[total]\` and carry exactly these clauses:

\`\`\`rattle
requires { spent ≤ budget }
ensures  { result ≡ true → spent + amount ≤ budget }
\`\`\`

Acceptance: the crate's conventional tests pass, and \`rattle-run --proved\` exits 0 with a verdict.`,
    reference: "bench/tasks/05-agent-spending/reference",
    crate_name: "agent_spending",
    tests: [
      "authorize(10000, 0, 3000) == true",
      "authorize(10000, 7000, 3000) == true",
      "authorize(10000, 7000, 3001) == false",
      "authorize(10000, 10000, 1) == false",
      "authorize(10000, 0, 0) == true",
    ],
  },
];

function listFiles(dir, base = dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) listFiles(p, base, out);
    else out.push(p.slice(base.length + 1));
  }
  return out;
}

const index = {
  name: "RattleBench",
  version: "0.1.0",
  protocol: {
    pinned_commit: meta.rattle_commit,
    compiler_sha256: meta.compiler_sha256,
    verification: "rattle-run --proved <submission> must exit 0; conventional tests must exit 0; immutable files must be unchanged",
    no_estimates: true,
  },
  tasks: [],
};

for (const task of TASKS) {
  const taskDir = join(BENCH, "tasks", task.id);
  mkdirSync(taskDir, { recursive: true });

  const taskMd = `# RattleBench ${task.id} — ${task.title}

**Difficulty:** ${task.difficulty}

## Task

${task.prompt}

## Immutable specification

\`\`\`rattle
${[...task.requires.map((r) => `requires { ${r} }`), ...task.ensures.map((e) => `ensures  { ${e} }`)].join("\n")}
\`\`\`

The contract above and this file are immutable. A submission that changes any clause, weakens
\`requires\`, adds axioms, or sets \`proved = False\` fails the task with \`spec_tampered\`.

## Conventional tests

The submitted crate must print the reference test results and exit 0:

${task.tests.map((x) => `- \`${x}\``).join("\n")}

## Proof requirement

\`\`\`sh
rattle-run --proved --name ${task.crate_name} <submission>
\`\`\`

Exit code 0 with a verdict is required. The compiler is pinned to upstream commit
\`${meta.rattle_commit}\`.

## Reference verification

\`${task.reference}\` is verified with the pinned compiler; the recorded output is in
\`pipeline/output/bench.${task.id}.proved.log\`.
`;
  writeFileSync(join(taskDir, "TASK.md"), taskMd);

  const refDir = join(ROOT, task.reference);
  const specHashes = {};
  const hashTargets = [];
  for (const rel of ["TASK.md"]) {
    hashTargets.push({ rel, abs: join(taskDir, rel) });
  }
  for (const folder of ["specs", "lemmas"]) {
    const d = join(refDir, folder);
    if (existsSync(d)) {
      for (const f of listFiles(d)) {
        hashTargets.push({ rel: join("reference", folder, f), abs: join(d, f) });
      }
    }
  }
  for (const { rel, abs } of hashTargets) {
    specHashes[rel] = sha256(readFileSync(abs));
  }
  const specSha = sha256(
    hashTargets
      .map(({ rel, abs }) => `${rel}\n${readFileSync(abs)}`)
      .sort()
      .join("\n"),
  );

  const record = {
    id: task.id,
    title: task.title,
    difficulty: task.difficulty,
    summary: task.summary,
    requires: task.requires,
    ensures: task.ensures,
    tests: task.tests,
    reference: task.reference,
    crate_name: task.crate_name,
    immutable_files: hashTargets.map((x) => x.rel),
    immutable_hashes: specHashes,
    spec_sha256: specSha,
    verification_command: `rattle-run --proved --name ${task.crate_name} <submission>`,
  };
  writeFileSync(join(taskDir, "task.json"), JSON.stringify(record, null, 2) + "\n");

  index.tasks.push({
    id: task.id,
    title: task.title,
    difficulty: task.difficulty,
    summary: task.summary,
    ensures: task.ensures,
    spec_sha256: specSha,
    verification_command: `rattle-run --proved --name ${task.crate_name} ${task.reference}`,
    reference: task.reference,
  });
}

writeFileSync(join(BENCH, "tasks.json"), JSON.stringify(index, null, 2) + "\n");
console.log(`wrote ${TASKS.length} task definitions and bench/tasks.json`);
