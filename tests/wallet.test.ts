import test from "node:test";
import assert from "node:assert/strict";
import {
  BUDGET,
  SCENARIOS,
  WALLET_TESTS,
  apply,
  fmtCents,
  initialState,
  invariants,
  type Mode,
  type WalletState,
} from "../src/lib/wallet.ts";

const runScenario = (id: string, mode: Mode = "naive"): WalletState => {
  const sc = SCENARIOS.find((s) => s.id === id)!;
  let s = initialState(mode);
  for (const step of sc.steps) s = step.run(s);
  return s;
};

test("both wallets pass all 12 conventional tests", () => {
  for (const mode of ["naive", "verified"] as Mode[]) {
    for (const t of WALLET_TESTS) {
      assert.equal(t.run(mode), true, `${mode}: ${t.name}`);
    }
  }
});

test("verified wallet preserves all invariants under every scenario", () => {
  for (const sc of SCENARIOS) {
    let s = initialState("verified");
    for (const step of sc.steps) s = step.run(s);
    const broken = invariants(s).filter((i) => !i.holds);
    assert.deepEqual(
      broken.map((b) => b.id),
      [],
      `verified broke ${broken.map((b) => b.id).join(",")} in ${sc.id}`,
    );
  }
});

test("naive wallet breaks an invariant in each scenario", () => {
  for (const sc of SCENARIOS) {
    const s = runScenario(sc.id, "naive");
    const broken = invariants(s).filter((i) => !i.holds);
    assert.ok(broken.length > 0, `naive should break an invariant in ${sc.id}`);
  }
});

test("overflow bypass: naive accepts the wrapped amount, verified rejects", () => {
  const naive = runScenario("overflow", "naive");
  assert.equal(naive.txs[1].status, "accepted");
  assert.ok(invariants(naive).some((i) => i.id === "I7" && !i.holds));

  const verified = runScenario("overflow", "verified");
  assert.equal(verified.txs[1].status, "rejected");
  assert.ok(invariants(verified).every((i) => i.holds));
});

test("duplicate request is a no-op in verified and charged twice in naive", () => {
  const naive = runScenario("duplicate", "naive");
  assert.equal(naive.spent, 6000);
  assert.ok(invariants(naive).some((i) => i.id === "I4" && !i.holds));

  const verified = runScenario("duplicate", "verified");
  assert.equal(verified.spent, 3000);
  assert.equal(verified.txs[1].status, "rejected");
  assert.ok(invariants(verified).every((i) => i.holds));
});

test("refund more than spent: naive invents money, verified rejects", () => {
  const naive = runScenario("refund", "naive");
  assert.notEqual(naive.available, 10000);
  assert.ok(invariants(naive).some((i) => i.id === "I5" && !i.holds));

  const verified = runScenario("refund", "verified");
  assert.equal(verified.available, 7000);
  assert.equal(verified.txs[1].status, "rejected");
  assert.ok(invariants(verified).every((i) => i.holds));
});

test("delegation: naive lets agents exceed the budget and their limits", () => {
  const naive = runScenario("delegation", "naive");
  assert.ok(invariants(naive).some((i) => i.id === "I6" && !i.holds));

  const verified = runScenario("delegation", "verified");
  // Second $60 delegation would allocate $120 > $100, so it is rejected.
  assert.equal(verified.txs[1].status, "rejected");
  assert.equal(verified.agents.length, 1);
  assert.ok(invariants(verified).every((i) => i.holds));
});

test("boundary: spending exactly the remaining balance is accepted, one cent more rejected", () => {
  const exact = apply(initialState("verified"), { kind: "charge", amount: BUDGET });
  assert.equal(exact.txs[0].status, "accepted");
  assert.equal(exact.available, 0);
  const over = apply(initialState("verified"), { kind: "charge", amount: BUDGET + 1 });
  assert.equal(over.txs[0].status, "rejected");
});

test("fmtCents formats integer cents exactly", () => {
  assert.equal(fmtCents(10000), "$100.00");
  assert.equal(fmtCents(4294957296), "$42,949,572.96");
  assert.equal(fmtCents(0), "$0.00");
});
