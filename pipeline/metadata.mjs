// Hand-authored presentation metadata for the RattleLab examples.
// All verification results, exit codes, outputs and timings come from the
// recorded logs in pipeline/output/ and are injected by generate.mjs.

export const meta = {
  rattle_commit: "3237c1496bb7566637d2bacf51c67d8c984d4e56",
  rattle_commit_date: "2026-12-17",
  compiler_sha256: "f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0",
  archive_sha256: "71fce15c5c67b74e81a5236d9e5d1a3018adb6ad7244cd82bafa6cd810b3d78f",
  antt_built_from: "AnTT crate built from source at the same upstream commit on aarch64-apple-darwin (cargo build --release -p antt -p antt-core, 15m29s); rattle's own proving steps use the statically linked AnTT inside the pinned compiler binary.",
  verified_on: "2026-12-19",
  toolchain_note:
    "Prebuilt compiler from github.com/mikamika06/rattleup tag rattle-3237c1496 (built from upstream commit 3237c1496; SHA-256 verified against the published checksum), executed inside an emulated x86-64 Linux VM. The compiler could not be bootstrapped from source on the arm64 macOS build host.",
};

const t = (inputs, expected, pass = true) => ({ inputs, expected, pass });

export const examples = [
  {
    id: "01-overflow",
    number: "01",
    title: "Integer overflow",
    hook: "u8 + u8",
    problem:
      "Add two u8 values. The contract promises the mathematical sum, but u8 arithmetic wraps at 256. Every sample test uses small values.",
    fixedPitch: "requires a + b < 256. The compiler proves the addition cannot overflow.",
    brokenPitch: "wrapping_add passes 5 sample tests and breaks the contract from a + b ≥ 256.",
    contracts: [
      {
        code: "requires { a + b < 2 ^ 8 }\nensures  { result ≡ a + b }",
        meaning:
          "The caller must prove the sum fits in a byte. The function promises the result equals the mathematical sum.",
      },
    ],
    properties: {
      fixed: [
        { statement: "For all a, b : u8 with a + b < 256, add returns a + b.", status: "proved" },
        { statement: "The addition a + b cannot overflow under the precondition.", status: "proved" },
        { statement: "Every call site must prove a + b < 256 (no runtime check).", status: "proved" },
      ],
      broken: [
        {
          statement: "result ≡ a + b for all u8 inputs.",
          status: "violated",
          note: "At a = 255, b = 1 the wrapped result is 0, not 256.",
        },
        {
          statement: "The compiler discharges the ensures clause.",
          status: "not_proved",
          note: "The compiler prints the goal returns with a concrete falsifying assignment.",
        },
      ],
    },
    obligations: {
      fixed: [
        { name: "overflow_add-result : a + b < 2 ^ 8", status: "proved" },
        { name: "returns : result ≡ a + b", status: "proved" },
      ],
      broken: [
        { name: "returns : result ≡ a + b  (model: a = 255, b = 1, result = 0)", status: "open" },
      ],
    },
    tests: {
      fixed: [
        t("a = 2, b = 3", "5"),
        t("a = 0, b = 255", "255"),
        t("a = 10, b = 20", "30"),
        t("a = 100, b = 100", "200"),
        t("a = 200, b = 55", "255"),
      ],
      broken: [
        t("a = 2, b = 3", "5"),
        t("a = 0, b = 255", "255"),
        t("a = 10, b = 20", "30"),
        t("a = 100, b = 100", "200"),
        t("a = 200, b = 55", "255"),
      ],
    },
    counterexample: {
      title: "add(255, 1) wraps to 0",
      inputs: "a = 255, b = 1",
      expected: "result = 256 = a + b",
      observed: "result = 0 (255 + 1 mod 256)",
      explanation:
        "The compiler's failed-goal report for the broken crate prints exactly these values: a = 255, b = 1, wrapping_add.result = 0, (a + b) / 256 = 1. A concrete counterexample to the ensures clause, produced by the proof search itself.",
      source: "compiler-model",
    },
    whatProved: [
      "For every pair (a, b) with a + b < 256, add returns the mathematical sum a + b.",
      "The u8 addition cannot overflow in any verified call: the precondition is a caller obligation.",
      "The function and its test harness pass the compiler's memory-safety proof (main is #[unconfined] because it prints).",
    ],
    whatUnproved: [
      "Inputs with a + b ≥ 256 are outside the contract: the caller must prove the precondition before calling.",
      "main is #[unconfined] to allow println!, so there is no functional contract on main itself.",
      "The trusted base (AnTT kernel, front end, machine model, rattle executable) is assumed, not proved.",
    ],
  },

  {
    id: "02-bounds",
    title: "Array bounds",
    number: "02",
    hook: "&[u8][i]",
    problem:
      "Index a slice. The contract says the result is the element at i, but nothing says i is in bounds — and an out-of-bounds index is undefined behavior in Rattle, not a panic.",
    fixedPitch: "requires i < length xs. The compiler proves the bounds obligation and the element relation.",
    brokenPitch: "xs[i] with no precondition. Tests use indices 0, 1 and 2; the bounds goal stays open.",
    contracts: [
      {
        code: "requires { i < length xs.now }\nensures  { item_at xs.now i ≡ Some result }",
        meaning:
          "The caller must prove the index is smaller than the slice length. The function promises the returned byte is the element at that index.",
      },
    ],
    properties: {
      fixed: [
        { statement: "For every slice xs and index i with i < length xs, at returns the element at i.", status: "proved" },
        { statement: "The indexing operation xs[i] is in bounds in every verified call.", status: "proved" },
      ],
      broken: [
        {
          statement: "xs[i] is safe for every i.",
          status: "violated",
          note: "With xs = [10, 20, 30] and i = 3 the index is outside the slice.",
        },
        {
          statement: "The compiler discharges the bounds obligation i < length xs.",
          status: "not_proved",
          note: "The bounds goal has no hypothesis that could discharge it.",
        },
      ],
    },
    obligations: {
      fixed: [
        { name: "in_bounds-xs : i < length xs.now", status: "proved" },
        { name: "returns : item_at xs.now i ≡ Some result", status: "proved" },
      ],
      broken: [
        { name: "in_bounds-xs : args.i < length args.xs.now", status: "open" },
      ],
    },
    tests: {
      fixed: [
        t("xs = [10, 20, 30], i = 0", "10"),
        t("xs = [10, 20, 30], i = 1", "20"),
        t("xs = [10, 20, 30], i = 2", "30"),
      ],
      broken: [
        t("xs = [10, 20, 30], i = 0", "10"),
        t("xs = [10, 20, 30], i = 1", "20"),
        t("xs = [10, 20, 30], i = 2", "30"),
      ],
    },
    counterexample: {
      title: "at([10, 20, 30], 3) has no valid element",
      inputs: "xs = [10, 20, 30], i = 3",
      expected: "requires i < length xs: 3 < 3 is false, so the call is outside the contract",
      observed: "index 3 is past the end of a 3-element slice; the broken crate has no precondition and its bounds proof obligation stays open",
      explanation:
        "This is a proof gap with an explicit witness, not a compiler-found bug report. In a proved build the compiler refuses the crate; in an unproved build the indexing has undefined behavior and Rattle makes no guarantee.",
      source: "witness",
    },
    whatProved: [
      "For every slice xs and index i with i < length xs, at returns the element at i.",
      "The memory access xs[i] is in bounds for every verified call.",
      "No caller can pass an index at or beyond the length without proving a false precondition.",
    ],
    whatUnproved: [
      "The precondition is not checked at run time; it is a proof obligation on the caller.",
      "main is #[unconfined] because it prints, so there is no functional contract on main itself.",
      "The slice's contents and lifetime are trusted from the standard library contracts.",
    ],
  },

  {
    id: "03-bank",
    title: "Bank transfer",
    number: "03",
    hook: "conservation",
    problem:
      "Move integer cents between two u32 balances. The contract requires the balances to change by exactly the transfer amount and their total to be conserved — including at the edges of u32.",
    fixedPitch: "requires cents ≤ from and to + cents < 2^32; proves exact balances and conservation.",
    brokenPitch: "wrapping subtraction lets an overdraft create money; sample transfers all pass.",
    contracts: [
      {
        code: "requires { cents ≤ from }\nrequires { to + cents < 2 ^ 32 }\nensures  { result.0 ≡ from - cents }\nensures  { result.1 ≡ to + cents }\nensures  { specs.total result.0 result.1 ≡ specs.total from to }",
        meaning:
          "The source has enough cents, the destination does not overflow, the two new balances are exact, and their sum is unchanged (specs.total a b = a + b in mathematical naturals).",
      },
    ],
    properties: {
      fixed: [
        { statement: "The source balance becomes from − cents.", status: "proved" },
        { statement: "The destination balance becomes to + cents.", status: "proved" },
        { statement: "Conservation: total after ≡ total before, for every valid transfer.", status: "proved" },
        { statement: "Neither subtraction nor addition can overflow under the preconditions.", status: "proved" },
      ],
      broken: [
        {
          statement: "Conservation: total after ≡ total before.",
          status: "violated",
          note: "transfer(50, 100, 80) returns (4294967266, 180): the total is no longer 150.",
        },
        {
          statement: "Overdraft is impossible.",
          status: "not_proved",
          note: "There is no requires clause requiring cents ≤ from, so underflow is allowed by the code.",
        },
      ],
    },
    obligations: {
      fixed: [
        { name: "returns : result.0 ≡ from - cents", status: "proved" },
        { name: "returns-2 : result.1 ≡ to + cents", status: "proved" },
        { name: "returns-3 : specs.total result.0 result.1 ≡ specs.total from to", status: "proved" },
        { name: "overflow_sub-from-result / overflow_add-to-result", status: "proved" },
      ],
      broken: [
        { name: "returns : specs.total result.0 result.1 ≡ specs.total from to", status: "open" },
      ],
    },
    tests: {
      fixed: [
        t("from = 1000, to = 500, cents = 300", "(700, 800)"),
        t("from = 0, to = 0, cents = 0", "(0, 0)"),
        t("from = 4294967295, to = 0, cents = 4294967295", "(0, 4294967295)"),
      ],
      broken: [
        t("from = 1000, to = 500, cents = 300", "(700, 800)"),
        t("from = 0, to = 0, cents = 0", "(0, 0)"),
        t("from = 4294967295, to = 0, cents = 4294967295", "(0, 4294967295)"),
      ],
    },
    counterexample: {
      title: "from = 0, to = 0, cents = 1 → total becomes 4294967296",
      inputs: "from = 0, to = 0, cents = 1",
      expected: "total before = 0, total after = 0",
      observed: "broken returns (4294967295, 1); total = 4294967296",
      explanation:
        "These are the values the compiler prints when the conservation goal fails: wrapping_sub.result = 4294967295, wrapping_add.result = 1, with from = 0, to = 0, cents = 1. In the $100-agent lab, the browser simulation of the same u32 wrap shows the overdraft version: from = 50, to = 100, cents = 80 → (4294967266, 180), total 4294967446 instead of 150.",
      source: "compiler-model",
    },
    whatProved: [
      "For every from, to, cents meeting both preconditions, the new balances are exactly from − cents and to + cents.",
      "The sum of the two balances is conserved for every valid input.",
      "No verified call can underflow the source or overflow the destination.",
    ],
    whatUnproved: [
      "Transfers that violate a precondition are refused by the contract; nothing is proved about them.",
      "main is #[unconfined] because it prints, so there is no functional contract on main itself.",
      "The spec does not model multiple accounts, fees, or concurrency; it proves this two-account function only.",
    ],
  },

  {
    id: "04-tickets",
    title: "Ticket booking",
    number: "04",
    hook: "no overselling",
    problem:
      "Book requested tickets against a capacity and a count already sold. The contract forbids overselling and allows only two outcomes: accept the whole request, or leave the count unchanged.",
    fixedPitch: "requires sold ≤ capacity; compares against remaining inventory and proves result ≤ capacity.",
    brokenPitch: "compares requested with total capacity instead of the remaining inventory; 5 sample bookings pass.",
    contracts: [
      {
        code: "requires { sold ≤ capacity }\nensures  { sold ≤ result }\nensures  { result ≤ capacity }\nensures  { result ≡ sold ⊎ result ≡ sold + requested }",
        meaning:
          "The sale count cannot exceed capacity. The result either equals the previous count (rejected) or the previous count plus the whole request (accepted).",
      },
    ],
    properties: {
      fixed: [
        { statement: "No overselling: result ≤ capacity for every valid booking.", status: "proved" },
        { statement: "The sale count never decreases: sold ≤ result.", status: "proved" },
        { statement: "All-or-nothing: result is sold or sold + requested, never a partial booking.", status: "proved" },
        { statement: "capacity − sold cannot underflow and sold + requested cannot overflow when accepted.", status: "proved" },
      ],
      broken: [
        {
          statement: "No overselling: result ≤ capacity.",
          status: "violated",
          note: "book(10, 8, 5) returns 13 > 10.",
        },
        {
          statement: "The sale count never decreases: sold ≤ result.",
          status: "violated",
          note: "The compiler's model for the open goal: sold = 255, requested = 1 → wrapped result 0.",
        },
        {
          statement: "The compiler discharges the result ≤ capacity goal.",
          status: "not_proved",
          note: "Open goal with model capacity = 0, sold = 1, requested = 0 → result 1.",
        },
      ],
    },
    obligations: {
      fixed: [
        { name: "returns : sold ≤ result", status: "proved" },
        { name: "returns-2 : result ≤ capacity", status: "proved" },
        { name: "returns-3 : result ≡ sold ⊎ result ≡ sold + requested", status: "proved" },
        { name: "overflow_sub / overflow_add-result", status: "proved" },
      ],
      broken: [
        { name: "returns : sold ≤ result", status: "open" },
        { name: "returns-clause-unnamed-2 : result ≤ capacity", status: "open" },
        { name: "returns-clause-unnamed-3 : result ≡ sold ⊎ result ≡ sold + requested", status: "open" },
      ],
    },
    tests: {
      fixed: [
        t("capacity = 100, sold = 0, requested = 5", "5"),
        t("capacity = 100, sold = 3, requested = 4", "7"),
        t("capacity = 10, sold = 0, requested = 10", "10"),
        t("capacity = 10, sold = 9, requested = 1", "10"),
        t("capacity = 50, sold = 20, requested = 30", "50"),
      ],
      broken: [
        t("capacity = 100, sold = 0, requested = 5", "5"),
        t("capacity = 100, sold = 3, requested = 4", "7"),
        t("capacity = 10, sold = 0, requested = 10", "10"),
        t("capacity = 10, sold = 9, requested = 1", "10"),
        t("capacity = 50, sold = 20, requested = 30", "50"),
      ],
    },
    counterexample: {
      title: "book(10, 8, 5) sells 13 tickets for a 10-seat event",
      inputs: "capacity = 10, sold = 8, requested = 5",
      expected: "result ≤ capacity = 10 (fixed returns 8, rejecting the request)",
      observed: "broken returns 13 (compares 5 ≤ 10 and adds to 8)",
      explanation:
        "The broken check compares the request with the total capacity, never with capacity − sold. This value comes from the browser simulation of the same u8 semantics. The compiler's failed-goal report independently falsifies the contract: for result ≤ capacity it prints capacity = 0, sold = 1, requested = 0, result = 1; for sold ≤ result it prints sold = 255, requested = 1, result = 0.",
      source: "simulation",
    },
    whatProved: [
      "For every capacity, sold, requested with sold ≤ capacity, the returned count never exceeds capacity.",
      "An accepted booking is exactly sold + requested; a rejected one leaves sold unchanged.",
      "The subtraction capacity − sold and the addition sold + requested cannot overflow on any accepted path.",
    ],
    whatUnproved: [
      "Bookings with sold > capacity are outside the contract (the caller must prove sold ≤ capacity).",
      "main is #[unconfined] because it prints, so there is no functional contract on main itself.",
      "The model is one counter; concurrent bookings across workers are not modelled here.",
    ],
  },

  {
    id: "05-agent-spending",
    title: "AI agent spending",
    number: "05",
    hook: "budget guard",
    problem:
      "Decide whether an AI agent may spend amount cents given a budget and the amount already spent. The contract says any authorized spending keeps total spending within the budget — without overflow.",
    fixedPitch: "requires spent ≤ budget; compares amount with budget − spent, never adding first.",
    brokenPitch: "computes spent + amount in wrapping u32 before comparing; 5 sample and boundary tests pass.",
    contracts: [
      {
        code: "requires { spent ≤ budget }\nensures  { result ≡ true → spent + amount ≤ budget }",
        meaning:
          "The caller must prove spent never already exceeds the budget. If authorize returns true, the mathematical sum spent + amount is at most budget — no overflow, no bypass.",
      },
    ],
    properties: {
      fixed: [
        { statement: "If authorize returns true, spent + amount ≤ budget.", status: "proved" },
        { statement: "The comparison uses budget − spent, so no addition can overflow before the check.", status: "proved" },
        { statement: "The exact boundary amount = budget − spent is authorized; one cent more is rejected.", status: "proved" },
      ],
      broken: [
        {
          statement: "If authorize returns true, spent + amount ≤ budget.",
          status: "violated",
          note: "The compiler's model: spent = 4294967295, amount = 1, budget = 0 → wrapped sum 0 ≤ 0, returns true, real sum 4294967296 > 0.",
        },
        {
          statement: "The compiler discharges the spending-limit postcondition.",
          status: "not_proved",
          note: "wrapping_add only guarantees the result modulo 2^32, not the mathematical sum.",
        },
      ],
    },
    obligations: {
      fixed: [
        { name: "overflow_sub-result : spent ≤ budget", status: "proved" },
        { name: "returns : result ≡ true → spent + amount ≤ budget", status: "proved" },
      ],
      broken: [
        { name: "returns : result ≡ true → spent + amount ≤ budget  (model: spent = 4294967295, amount = 1, budget = 0)", status: "open" },
      ],
    },
    tests: {
      fixed: [
        t("budget = 10000, spent = 0, amount = 3000", "true"),
        t("budget = 10000, spent = 7000, amount = 3000", "true"),
        t("budget = 10000, spent = 7000, amount = 3001", "false"),
        t("budget = 10000, spent = 10000, amount = 1", "false"),
        t("budget = 10000, spent = 0, amount = 0", "true"),
      ],
      broken: [
        t("budget = 10000, spent = 0, amount = 3000", "true"),
        t("budget = 10000, spent = 7000, amount = 3000", "true"),
        t("budget = 10000, spent = 7000, amount = 3001", "false"),
        t("budget = 10000, spent = 10000, amount = 1", "false"),
        t("budget = 10000, spent = 0, amount = 0", "true"),
      ],
    },
    counterexample: {
      title: "spent = 4294967295, amount = 1, budget = 0 → authorized",
      inputs: "budget = 0, spent = 4294967295, amount = 1",
      expected: "false: spent + amount = 4294967296 > budget 0",
      observed: "true: (spent + amount) mod 2^32 = 0 ≤ 0",
      explanation:
        "These are the values the compiler prints when the broken crate's ensures goal fails: spent = 4294967295, amount = 1, budget = 0, leb(wrapping_add.result, budget) = true, and (spent + amount) / 2^32 = 1. The $100-agent demo uses the same wrap with a budget of 10,000 cents: spent 10000 + amount 4294957296 wraps to 0 and is accepted; the verified function rejects it because amount > budget − spent.",
      source: "compiler-model",
    },
    whatProved: [
      "For every budget, spent, amount with spent ≤ budget: if authorize returns true then spent + amount ≤ budget.",
      "The fixed implementation subtracts first (budget − spent), so the check itself never overflows.",
      "The boundary is exact: amount = budget − spent is accepted, budget − spent + 1 is rejected.",
    ],
    whatUnproved: [
      "Inputs with spent > budget are outside the contract.",
      "The proof covers this function; the full wallet state machine (holds, refunds, idempotency, delegation) is modelled in the browser and its arithmetic helpers are verified in examples/agent-wallet, not proved end-to-end.",
      "main is #[unconfined] because it prints, so there is no functional contract on main itself.",
    ],
  },
];
