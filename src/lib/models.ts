import type { ExampleData, Variant } from "./types";

export const MAX_U8 = 255;
export const MAX_U32 = 4294967295;

export const u8 = (x: number) => x & 0xff;
export const u32 = (x: number) => x >>> 0;

export type CustomInputs = Record<string, string>;

export type EvalOutcome = {
  tone: "ok" | "warn" | "bad";
  title: string;
  detail: string;
  result?: string;
};

function parseUint(raw: string, max: number): { ok: true; value: number } | { ok: false; error: string } {
  const trimmed = raw.trim().replace(/_/g, "");
  if (trimmed === "" || !/^\d+$/.test(trimmed)) {
    return { ok: false, error: `Expected a non-negative integer, got "${raw}"` };
  }
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value > max) {
    return { ok: false, error: `Value must be between 0 and ${max.toLocaleString("en-US")}` };
  }
  return { ok: true, value };
}

/**
 * Browser simulation of the same integer semantics as the Rattle source.
 * This is a conventional evaluation on one chosen input. It is NOT the
 * formal proof checker; the proof results come from the recorded compiler runs.
 */
export function evaluateCustom(exampleId: string, variant: Variant, raw: CustomInputs): EvalOutcome {
  switch (exampleId) {
    case "01-overflow": {
      const a = parseUint(raw.a ?? "200", MAX_U8);
      const b = parseUint(raw.b ?? "100", MAX_U8);
      if (!a.ok) return { tone: "bad", title: "Invalid input", detail: a.error };
      if (!b.ok) return { tone: "bad", title: "Invalid input", detail: b.error };
      const sum = a.value + b.value;
      if (variant === "broken") {
        const got = u8(sum);
        if (sum >= 256) {
          return {
            tone: "bad",
            title: "Contract violated",
            detail: `add(${a.value}, ${b.value}) wrapped to ${got}, but the contract promises result ≡ a + b = ${sum}.`,
            result: String(got),
          };
        }
        return {
          tone: "ok",
          title: "Contract holds on this input",
          detail: `add(${a.value}, ${b.value}) = ${got} = a + b. The proof says nothing about the 65,280 other input pairs.`,
          result: String(got),
        };
      }
      if (sum >= 256) {
        return {
          tone: "warn",
          title: "Precondition not met",
          detail: `requires a + b < 256 fails for (${a.value}, ${b.value}): a + b = ${sum}. This input is outside the function's contract; the caller must not call add here.`,
        };
      }
      return {
        tone: "ok",
        title: "Within contract",
        detail: `requires ${a.value} + ${b.value} < 256 holds; add returns ${sum}. The contract is proved for every input satisfying the precondition.`,
        result: String(sum),
      };
    }

    case "02-bounds": {
      const xs = (raw.xs ?? "10,20,30")
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
        .map((s) => parseUint(s, MAX_U8));
      const badElem = xs.find((x) => !x.ok);
      if (badElem && !badElem.ok) return { tone: "bad", title: "Invalid array", detail: badElem.error };
      const len = xs.length;
      if (len === 0) return { tone: "bad", title: "Invalid array", detail: "The array must contain at least one u8." };
      const i = parseUint(raw.i ?? "3", 1000);
      if (!i.ok) return { tone: "bad", title: "Invalid index", detail: i.error };
      const arr = xs.map((x) => (x as { ok: true; value: number }).value);
      if (i.value >= len) {
        if (variant === "broken") {
          return {
            tone: "bad",
            title: "Out-of-bounds access",
            detail: `at([${arr.join(", ")}], ${i.value}) indexes past the end: length is ${len}, but the broken version has no requires clause and no bounds proof. The compiler reports the bounds obligation as open.`,
          };
        }
        return {
          tone: "warn",
          title: "Precondition not met",
          detail: `requires i < length xs fails: i = ${i.value}, length = ${len}. The verified function only accepts indices below ${len}.`,
        };
      }
      const value = arr[i.value];
      return {
        tone: "ok",
        title: "Within contract",
        detail:
          variant === "broken"
            ? `at([${arr.join(", ")}], ${i.value}) = ${value}. This input is in bounds, but the proof obligation i < length xs is open for all i.`
            : `requires ${i.value} < ${len} holds; at returns ${value}, and get_elem? xs i ≡ Some result is proved for every in-bounds index.`,
        result: String(value),
      };
    }

    case "03-bank": {
      const from = parseUint(raw.from ?? "50", MAX_U32);
      const to = parseUint(raw.to ?? "100", MAX_U32);
      const cents = parseUint(raw.cents ?? "80", MAX_U32);
      if (!from.ok) return { tone: "bad", title: "Invalid input", detail: from.error };
      if (!to.ok) return { tone: "bad", title: "Invalid input", detail: to.error };
      if (!cents.ok) return { tone: "bad", title: "Invalid input", detail: cents.error };
      const before = from.value + to.value;
      if (variant === "broken") {
        const nf = u32(from.value - cents.value);
        const nt = u32(to.value + cents.value);
        const after = nf + nt;
        if (after !== before) {
          return {
            tone: "bad",
            title: "Conservation violated",
            detail: `transfer(${from.value}, ${to.value}, ${cents.value}) returned (${nf}, ${nt}). Total before: ${before}; total after: ${after}. Money was ${after > before ? "created" : "destroyed"}.`,
            result: `(${nf}, ${nt})`,
          };
        }
        return {
          tone: "ok",
          title: "Conservation holds on this input",
          detail: `transfer(${from.value}, ${to.value}, ${cents.value}) = (${nf}, ${nt}); total stays ${before}. The proof of conservation still fails for all inputs.`,
          result: `(${nf}, ${nt})`,
        };
      }
      if (cents.value > from.value) {
        return {
          tone: "warn",
          title: "Precondition not met",
          detail: `requires cents ≤ from fails: ${cents.value} ≤ ${from.value} is false. An overdraft is outside the contract.`,
        };
      }
      if (to.value + cents.value >= 2 ** 32) {
        return {
          tone: "warn",
          title: "Precondition not met",
          detail: `requires to + cents < 2^32 fails: ${to.value} + ${cents.value} = ${to.value + cents.value}.`,
        };
      }
      const nf = from.value - cents.value;
      const nt = to.value + cents.value;
      return {
        tone: "ok",
        title: "Within contract",
        detail: `transfer returns (${nf}, ${nt}); the balances add up to ${nf + nt} = ${before}. Proved for every input meeting both preconditions.`,
        result: `(${nf}, ${nt})`,
      };
    }

    case "04-tickets": {
      const capacity = parseUint(raw.capacity ?? "10", MAX_U8);
      const sold = parseUint(raw.sold ?? "8", MAX_U8);
      const requested = parseUint(raw.requested ?? "5", MAX_U8);
      if (!capacity.ok) return { tone: "bad", title: "Invalid input", detail: capacity.error };
      if (!sold.ok) return { tone: "bad", title: "Invalid input", detail: sold.error };
      if (!requested.ok) return { tone: "bad", title: "Invalid input", detail: requested.error };
      if (variant === "broken") {
        const result =
          requested.value <= capacity.value ? u8(sold.value + requested.value) : sold.value;
        if (result > capacity.value) {
          return {
            tone: "bad",
            title: "No-overselling contract violated",
            detail: `book(${capacity.value}, ${sold.value}, ${requested.value}) returned ${result}, which exceeds capacity ${capacity.value}. ${result - capacity.value} ticket(s) oversold.`,
            result: String(result),
          };
        }
        return {
          tone: "ok",
          title: "Contract holds on this input",
          detail: `book(${capacity.value}, ${sold.value}, ${requested.value}) = ${result} ≤ ${capacity.value}. The proof still fails for the inputs where capacity − sold < requested ≤ capacity.`,
          result: String(result),
        };
      }
      if (sold.value > capacity.value) {
        return {
          tone: "warn",
          title: "Precondition not met",
          detail: `requires sold ≤ capacity fails: ${sold.value} ≤ ${capacity.value} is false.`,
        };
      }
      const remaining = capacity.value - sold.value;
      const result = requested.value <= remaining ? sold.value + requested.value : sold.value;
      return {
        tone: "ok",
        title: "Within contract",
        detail: `remaining = ${capacity.value} − ${sold.value} = ${remaining}; requested = ${requested.value}; returned ${result}. The result is between sold and capacity for every valid input.`,
        result: String(result),
      };
    }

    case "05-agent-spending": {
      const budget = parseUint(raw.budget ?? "10000", MAX_U32);
      const spent = parseUint(raw.spent ?? "10000", MAX_U32);
      const amount = parseUint(raw.amount ?? "4294957296", MAX_U32);
      if (!budget.ok) return { tone: "bad", title: "Invalid input", detail: budget.error };
      if (!spent.ok) return { tone: "bad", title: "Invalid input", detail: spent.error };
      if (!amount.ok) return { tone: "bad", title: "Invalid input", detail: amount.error };
      if (variant === "broken") {
        const wrapped = u32(spent.value + amount.value);
        const allowed = wrapped <= budget.value;
        const real = spent.value + amount.value;
        if (allowed && real > budget.value) {
          return {
            tone: "bad",
            title: "Spending-limit contract violated",
            detail: `authorize(${budget.value}, ${spent.value}, ${amount.value}) returned true because (spent + amount) wrapped to ${wrapped} ≤ ${budget.value}. The real total is ${real}, which exceeds the budget by ${real - budget.value} cents.`,
            result: "true",
          };
        }
        if (allowed) {
          return {
            tone: "ok",
            title: "Contract holds on this input",
            detail: `authorize returned true; spent + amount = ${real} ≤ ${budget.value}. The proof still fails at overflow values.`,
            result: "true",
          };
        }
        return {
          tone: "ok",
          title: "Contract holds on this input",
          detail: `authorize returned false (wrapped sum ${wrapped} > ${budget.value}).`,
          result: "false",
        };
      }
      if (spent.value > budget.value) {
        return {
          tone: "warn",
          title: "Precondition not met",
          detail: `requires spent ≤ budget fails: ${spent.value} ≤ ${budget.value} is false.`,
        };
      }
      const allowed = amount.value <= budget.value - spent.value;
      const real = spent.value + amount.value;
      if (allowed) {
        return {
          tone: "ok",
          title: "Within contract",
          detail: `amount ${amount.value} ≤ remaining ${budget.value - spent.value}, so authorize returns true. spent + amount = ${real} ≤ ${budget.value} is proved with no overflow.`,
          result: "true",
        };
      }
      return {
        tone: "ok",
        title: "Within contract",
        detail: `amount ${amount.value} > remaining ${budget.value - spent.value}, so authorize returns false. The contract allows any true result to satisfy spent + amount ≤ budget.`,
        result: "false",
      };
    }

    default:
      return { tone: "warn", title: "No simulation", detail: "This example has no browser model." };
  }
}

export function defaultInputs(exampleId: string, variant: Variant): CustomInputs {
  switch (exampleId) {
    case "01-overflow":
      return { a: "200", b: "100" };
    case "02-bounds":
      return { xs: "10,20,30", i: "3" };
    case "03-bank":
      return { from: variant === "broken" ? "50" : "1000", to: "100", cents: "80" };
    case "04-tickets":
      return { capacity: "10", sold: "8", requested: "5" };
    case "05-agent-spending":
      return {
        budget: "10000",
        spent: variant === "broken" ? "10000" : "7000",
        amount: variant === "broken" ? "4294957296" : "3000",
      };
    default:
      return {};
  }
}

export function runConventionalTests(example: ExampleData, variant: Variant) {
  return example.tests[variant].map((tc) => {
    const r = evaluateCustom(example.id, variant, parseTestInputs(tc.inputs));
    return { ...tc, pass: tc.pass, observed: r.result ?? r.title };
  });
}

export function parseTestInputs(inputs: string): CustomInputs {
  // Input strings in the generated data look like: "a = 2, b = 3"
  const out: CustomInputs = {};
  for (const part of inputs.split(",")) {
    const [k, v] = part.split("=").map((s) => s.trim());
    if (k && v !== undefined) out[k] = v;
  }
  return out;
}
