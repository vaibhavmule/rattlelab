export type Variant = "fixed" | "broken";
export type Mode = "proved" | "unproved";

export type RunRecord = {
  variant: Variant;
  mode: Mode;
  command: string;
  exit_code: number;
  elapsed_s?: number;
  stdout: string;
  stderr: string;
  status: "verified" | "proof_failed" | "compiler_error" | "ran_unproved";
};

export type Property = {
  statement: string;
  status: "proved" | "not_proved" | "violated";
  note?: string;
};

export type Obligation = {
  name: string;
  status: "proved" | "open" | "not-generated";
  note?: string;
};

export type TestCase = {
  inputs: string;
  expected: string;
  pass: boolean;
  observed?: string;
};

export type FileEntry = {
  path: string;
  label: string;
  kind: "rt" | "spec" | "proof";
  fixed: string;
  broken: string;
};

export type Counterexample = {
  title: string;
  inputs: string;
  expected: string;
  observed: string;
  explanation: string;
  source: "compiler-model" | "conventional-run" | "simulation";
};

export type ExampleData = {
  id: string;
  number: string;
  title: string;
  hook: string;
  problem: string;
  fixedPitch: string;
  brokenPitch: string;
  files: FileEntry[];
  properties: Record<Variant, Property[]>;
  obligations: Record<Variant, Obligation[]>;
  tests: Record<Variant, TestCase[]>;
  counterexample: Counterexample;
  whatProved: string[];
  whatUnproved: string[];
  contracts: { code: string; meaning: string }[];
  runs: RunRecord[];
  downloadDir: string;
};

export type Meta = {
  rattle_commit: string;
  rattle_commit_date: string;
  compiler_sha256: string;
  archive_sha256: string;
  antt_built_from: string;
  verified_on: string;
  toolchain_note: string;
};

export type BenchTask = {
  id: string;
  title: string;
  summary: string;
  difficulty: string;
  ensures: string[];
  spec_sha256: string;
  reference_verdict: "verified" | "unverified" | "missing";
};

export type Dataset = {
  meta: Meta;
  examples: ExampleData[];
  bench: { tasks: BenchTask[] };
  wallet: { run?: RunRecord; verified_functions?: number };
};
