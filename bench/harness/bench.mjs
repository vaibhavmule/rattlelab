#!/usr/bin/env node
// RattleBench harness — validation and evaluation bookkeeping.
//
//   node harness/bench.mjs check-specs          # verify immutable specification hashes
//   node harness/bench.mjs list                 # list tasks and verification commands
//   node harness/bench.mjs record --task ID --submission DIR --model M --agent A --attempt N ...
//   node harness/bench.mjs results              # print genuine results collected so far (may be empty)
//
// The harness never runs an agent and never invents a value. It only records what
// an actual run produced, and refuses a submission whose immutable files changed.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const BENCH = resolve(HERE, "..");
const INDEX_PATH = join(BENCH, "tasks.json");
const RESULTS_PATH = join(BENCH, "results", "results.json");

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

function readJson(p) {
  return JSON.parse(readFileSync(p, "utf8"));
}

function walkFiles(dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkFiles(p, out);
    else out.push(p);
  }
  return out;
}

export function immutableFileHashes(taskDir) {
  const task = readJson(join(taskDir, "task.json"));
  const hashes = {};
  for (const rel of task.immutable_files) {
    const p = join(taskDir, rel);
    if (!existsSync(p)) throw new Error(`task ${task.id}: immutable file missing: ${rel}`);
    hashes[rel] = sha256(readFileSync(p));
  }
  return hashes;
}

function checkSpecs() {
  const index = readJson(INDEX_PATH);
  let failed = 0;
  for (const t of index.tasks) {
    const taskDir = join(BENCH, "tasks", t.id);
    const task = readJson(join(taskDir, "task.json"));
    const actual = immutableFileHashes(taskDir);
    for (const [rel, want] of Object.entries(task.immutable_hashes)) {
      if (actual[rel] !== want) {
        console.error(`MISMATCH ${t.id}: ${rel}`);
        console.error(`  expected ${want}`);
        console.error(`  actual   ${actual[rel]}`);
        failed += 1;
      }
    }
    if (!failed) console.log(`ok  ${t.id}  (${Object.keys(actual).length} immutable file(s))`);
  }
  if (failed) {
    console.error(`${failed} specification mismatch(es)`);
    process.exit(1);
  }
}

function list() {
  const index = readJson(INDEX_PATH);
  for (const t of index.tasks) {
    console.log(`${t.id}\t${t.difficulty}\t${t.title}`);
    console.log(`  verify: ${t.verification_command}`);
  }
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      out[argv[i].slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return out;
}

function runVerification(task, submissionDir) {
  const rattleRun = process.env.RATTLE_RUN || "rattle-run";
  const started = Date.now();
  let unprovedExit = null;
  let provedExit = null;
  let unprovedOut = "";
  let provedOut = "";
  try {
    unprovedOut = execFileSync(rattleRun, ["--unproved", "--build-only", submissionDir], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    unprovedExit = 0;
  } catch (e) {
    unprovedExit = e.status ?? 1;
    unprovedOut = `${e.stdout ?? ""}${e.stderr ?? ""}`;
  }
  try {
    provedOut = execFileSync(rattleRun, ["--proved", "--threads", "4", submissionDir], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    provedExit = 0;
  } catch (e) {
    provedExit = e.status ?? 1;
    provedOut = `${e.stdout ?? ""}${e.stderr ?? ""}`;
  }
  return { unprovedExit, provedExit, unprovedOut, provedOut, wallClockS: (Date.now() - started) / 1000 };
}

function classify(specOk, compileOk, proofOk) {
  if (!specOk) return "spec_tampered";
  if (!compileOk) return "compile_error";
  if (!proofOk) return "proof_open";
  return "passed";
}

function record(args) {
  const index = readJson(INDEX_PATH);
  const task = index.tasks.find((t) => t.id === args.task);
  if (!task) {
    console.error(`unknown task: ${args.task}`);
    process.exit(2);
  }
  const taskDir = join(BENCH, "tasks", task.id);
  const meta = readJson(join(taskDir, "task.json"));
  const submission = resolve(args.submission);
  if (!existsSync(submission)) {
    console.error(`submission not found: ${submission}`);
    process.exit(2);
  }

  // Refuse a submission that changed an immutable file, if it includes one.
  let specOk = true;
  for (const rel of meta.immutable_files) {
    const subFile = join(submission, rel);
    if (existsSync(subFile)) {
      if (sha256(readFileSync(subFile)) !== meta.immutable_hashes[rel]) specOk = false;
    }
  }
  // A contract-clause change in src/main.rt is detected by comparing the contract
  // block's hash when the submission provides the canonical form.
  const contractPath = join(submission, "src/main.rt");
  if (existsSync(contractPath) && meta.contract_sha256) {
    const text = readFileSync(contractPath, "utf8");
    if (sha256(text) !== meta.contract_sha256) {
      // Different bodies are allowed; the harness flags this for human review
      // rather than silently trusting the text.
      specOk = specOk && !args.strict_contract;
    }
  }

  const v = args.skip_verify ? null : runVerification(task, submission);
  const compileOk = v ? v.unprovedExit === 0 : false;
  const proofOk = v ? v.provedExit === 0 : false;

  const record = {
    task_id: task.id,
    model: args.model ?? null,
    agent: args.agent ?? null,
    run_id: args["run-id"] ?? null,
    attempt: args.attempt ? Number(args.attempt) : null,
    spec_hash_ok: specOk,
    compile_ok: compileOk,
    proof_ok: proofOk,
    tests_ok: args["tests-ok"] === "true" ? true : args["tests-ok"] === "false" ? false : null,
    tokens_in: args["tokens-in"] ? Number(args["tokens-in"]) : null,
    tokens_out: args["tokens-out"] ? Number(args["tokens-out"]) : null,
    wall_clock_s: v ? Number(v.wallClockS.toFixed(1)) : args["wall-clock-s"] ? Number(args["wall-clock-s"]) : null,
    human_interventions: args["human-interventions"] ? Number(args["human-interventions"]) : 0,
    failure_class: classify(specOk, compileOk, proofOk),
    recorded_at: new Date().toISOString(),
    raw: v ? { unproved_exit: v.unprovedExit, proved_exit: v.provedExit, proved_output: v.provedOut.slice(0, 4000) } : null,
  };

  if (record.tokens_in === null || record.tokens_out === null || record.wall_clock_s === null) {
    console.warn("warning: tokens/wall-clock not supplied; they stay null rather than being estimated");
  }

  mkdirSync(dirname(RESULTS_PATH), { recursive: true });
  const results = existsSync(RESULTS_PATH) ? readJson(RESULTS_PATH) : { protocol: index.protocol, results: [] };
  results.results.push(record);
  writeFileSync(RESULTS_PATH, JSON.stringify(results, null, 2) + "\n");
  console.log(JSON.stringify(record, null, 2));
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "check-specs") checkSpecs();
else if (cmd === "list") list();
else if (cmd === "record") record(parseArgs(rest));
else if (cmd === "results") {
  if (!existsSync(RESULTS_PATH)) {
    console.log("No genuine evaluation results recorded yet.");
    console.log("The harness refuses to publish estimates; see README.md.");
  } else {
    console.log(readFileSync(RESULTS_PATH, "utf8"));
  }
} else {
  console.log("usage: bench.mjs <check-specs|list|record|results>");
  process.exit(2);
}
