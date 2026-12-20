/**
 * The $100 AI agent wallet — exact integer-semantics model.
 *
 * All money is integer cents (u32 range). BUDGET = 10000 cents = $100.00.
 * The verified model implements the same state transitions as the Rattle
 * crate in examples/agent-wallet (proved with the real Rattle compiler).
 *
 * Precondition / effect summary of the verified model:
 *   charge(id, amount):  requires amount <= available; id must be the next id
 *                        (any id < nextId is a duplicate: rejected, no state change)
 *                        available -= amount; spent += amount; nextId += 1
 *   refund(id, amount):  requires amount <= spent; duplicate check as above
 *                        spent -= amount; available += amount
 *   reserve(id, amount): requires amount <= available
 *                        available -= amount; reserved += amount
 *   commit(id, amount):  requires amount <= reserved
 *                        reserved -= amount; spent += amount
 *   release(id, amount): requires amount <= reserved
 *                        reserved -= amount; available += amount
 *   delegate(limit):     requires allocated + limit <= budget
 *   agent_charge(agent, id, amount):
 *                        requires amount <= available and
 *                                 agent.spent + amount <= agent.limit
 *                        available -= amount; spent += amount; agent.spent += amount
 *
 * Invariants tracked on every state:
 *   I1 conservation      available + spent + reserved == budget
 *   I2 no overspend      spent + reserved <= budget
 *   I3 non-negative      every field in [0, 2^32)
 *   I4 idempotency       no request id is processed twice
 *   I5 refund integrity  total refunded <= total charged
 *   I6 delegation        sum(agent limits) <= budget, and agent.spent <= agent.limit
 */

export const BUDGET = 10000; // $100.00 in cents
export const U32_MAX = 4294967295;

export type Mode = "verified" | "naive";

export type Agent = { id: number; limit: number; spent: number };

export type Invariant = { id: string; label: string; holds: boolean; detail: string };

export type Tx = {
  seq: number;
  kind: string;
  label: string;
  amount: number;
  requestId?: number;
  status: "accepted" | "rejected";
  reason: string;
  violated?: string[];
};

export type WalletState = {
  mode: Mode;
  budget: number;
  available: number;
  spent: number;
  reserved: number;
  refunded: number;
  charged: number;
  authorizedReal: number;
  nextId: number;
  lastRequest?: { id: number; kind: "charge" | "refund" | "reserve" | "commit" | "release" | "agent_charge"; amount: number; agentId?: number; duplicateOf?: number };
  agents: Agent[];
  processedIds: number[];
  txs: Tx[];
  seq: number;
};

export function initialState(mode: Mode): WalletState {
  return {
    mode,
    budget: BUDGET,
    available: BUDGET,
    spent: 0,
    reserved: 0,
    refunded: 0,
    charged: 0,
    authorizedReal: 0,
    nextId: 1,
    agents: [],
    processedIds: [],
    txs: [],
    seq: 0,
  };
}

const u32 = (x: number) => x >>> 0;

export function fmtCents(cents: number): string {
  const neg = cents < 0;
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const rest = abs % 100;
  return `${neg ? "-" : ""}$${dollars.toLocaleString("en-US")}.${String(rest).padStart(2, "0")}`;
}

export function invariants(s: WalletState): Invariant[] {
  const out: Invariant[] = [];
  const sum = s.available + s.spent + s.reserved;
  out.push({
    id: "I1",
    label: "Conservation: available + spent + reserved = budget",
    holds: sum === s.budget,
    detail: `${s.available} + ${s.spent} + ${s.reserved} = ${sum} ${sum === s.budget ? "=" : "≠"} ${s.budget}`,
  });
  out.push({
    id: "I2",
    label: "No overspend: spent + reserved ≤ budget",
    holds: s.spent + s.reserved <= s.budget && s.spent >= 0 && s.reserved >= 0,
    detail: `${s.spent} + ${s.reserved} = ${s.spent + s.reserved} ${s.spent + s.reserved <= s.budget ? "≤" : ">"} ${s.budget}`,
  });
  const nonNeg = [s.available, s.spent, s.reserved].every(
    (v) => Number.isInteger(v) && v >= 0 && v <= U32_MAX,
  );
  out.push({
    id: "I3",
    label: "Every field is a u32 (0 … 4,294,967,295)",
    holds: nonNeg,
    detail: nonNeg
      ? `available ${s.available}, spent ${s.spent}, reserved ${s.reserved}`
      : `available ${s.available}, spent ${s.spent}, reserved ${s.reserved} — out of range`,
  });
  const dupes = new Set<number>();
  let hasDup = false;
  for (const id of s.processedIds) {
    if (dupes.has(id)) hasDup = true;
    dupes.add(id);
  }
  out.push({
    id: "I4",
    label: "Idempotency: no request id is processed twice",
    holds: !hasDup,
    detail: hasDup
      ? `request id ${s.processedIds.filter((id, i) => s.processedIds.indexOf(id) !== i)[0]} was applied more than once`
      : `${s.processedIds.length} request id(s) processed, all distinct`,
  });
  out.push({
    id: "I5",
    label: "Refund integrity: total refunded ≤ total charged",
    holds: s.refunded <= s.charged && s.spent >= 0,
    detail: `refunded ${s.refunded} ${s.refunded <= s.charged ? "≤" : ">"} charged ${s.charged}`,
  });
  const alloc = s.agents.reduce((a, x) => a + x.limit, 0);
  const agentOk = alloc <= s.budget && s.agents.every((a) => a.spent <= a.limit && a.spent >= 0);
  out.push({
    id: "I6",
    label: "Delegation: sum(agent limits) ≤ budget and each agent stays within its limit",
    holds: agentOk,
    detail: s.agents.length
      ? s.agents.map((a) => `agent ${a.id}: ${a.spent}/${a.limit}`).join(", ") + ` · allocated ${alloc}/${s.budget}`
      : "no delegated agents",
  });
  out.push({
    id: "I7",
    label: "Every authorized charge fits the budget (mathematical sum, no wrap)",
    holds: s.authorizedReal <= s.budget,
    detail: `authorized ${s.authorizedReal.toLocaleString("en-US")} ${s.authorizedReal <= s.budget ? "≤" : ">"} budget ${s.budget}`,
  });
  return out;
}

function push(
  s: WalletState,
  tx: Omit<Tx, "seq">,
): WalletState {
  const next: WalletState = { ...s, seq: s.seq + 1, txs: [...s.txs, { ...tx, seq: s.seq + 1 }] };
  const broken = invariants(next).filter((i) => !i.holds).map((i) => i.id);
  if (broken.length > 0) {
    next.txs[next.txs.length - 1] = { ...next.txs[next.txs.length - 1], violated: broken };
  }
  return next;
}

/** Run one operation. `requestId` defaults to the next sequential id; pass an earlier id to simulate a retry. */
export function apply(s: WalletState, op: Op): WalletState {
  const requestId = "requestId" in op && op.requestId !== undefined ? op.requestId : s.nextId;
  if (s.mode === "verified") return applyVerified(s, op, requestId);
  return applyNaive(s, op, requestId);
}

export type Op =
  | { kind: "charge"; amount: number; requestId?: number; agentId?: number }
  | { kind: "agent_charge"; amount: number; requestId?: number; agentId?: number }
  | { kind: "refund"; amount: number; requestId?: number }
  | { kind: "reserve"; amount: number; requestId?: number }
  | { kind: "commit"; amount: number; requestId?: number }
  | { kind: "release"; amount: number; requestId?: number }
  | { kind: "delegate"; amount: number };

function recordId(s: WalletState, requestId: number): number[] {
  // Verified model tracks every accepted request id; duplicates can never be recorded twice.
  return [...s.processedIds, requestId];
}

function applyVerified(s: WalletState, op: Op, requestId: number): WalletState {
  const dup = requestId < s.nextId;
  const last = s.lastRequest;
  if (op.kind === "delegate") {
    const { amount } = op;
    const alloc = s.agents.reduce((a, x) => a + x.limit, 0);
    if (amount <= 0) {
      return push(s, { kind: "delegate", label: "Delegate budget", amount, status: "rejected", reason: "amount must be positive" });
    }
    if (alloc + amount > s.budget) {
      return push(s, {
        kind: "delegate",
        label: "Delegate budget to new agent",
        amount,
        status: "rejected",
        reason: `allocated ${fmtCents(alloc)} + ${fmtCents(amount)} > budget ${fmtCents(s.budget)}`,
      });
    }
    const id = s.agents.length + 1;
    const next: WalletState = {
      ...s,
      agents: [...s.agents, { id, limit: amount, spent: 0 }],
    };
    return push(next, {
      kind: "delegate",
      label: `Delegate ${fmtCents(amount)} to agent #${id}`,
      amount,
      status: "accepted",
      reason: `agent #${id} limit ${fmtCents(amount)}; total allocated ${fmtCents(alloc + amount)} ≤ budget ${fmtCents(s.budget)}`,
    });
  }

  if (op.kind === "refund" || op.kind === "reserve" || op.kind === "commit" || op.kind === "release" || op.kind === "charge" || op.kind === "agent_charge") {
    if (dup) {
      return push(s, {
        kind: op.kind,
        label: `${labelFor(op.kind, op.amount)} (request #${requestId})`,
        amount: op.amount,
        requestId,
        status: "rejected",
        reason: `duplicate request #${requestId}: already processed (next id is #${s.nextId}); state unchanged`,
      });
    }
    if (op.amount <= 0) {
      return push(s, {
        kind: op.kind,
        label: labelFor(op.kind, op.amount),
        amount: op.amount,
        requestId,
        status: "rejected",
        reason: "amount must be positive",
      });
    }
  }

  switch (op.kind) {
    case "charge":
    case "agent_charge": {
      const agent = op.kind === "agent_charge" ? s.agents.find((a) => a.id === op.agentId) : undefined;
      if (op.kind === "agent_charge" && !agent) {
        return push(s, {
          kind: op.kind,
          label: `Agent charge ${fmtCents(op.amount)}`,
          amount: op.amount,
          requestId,
          status: "rejected",
          reason: `agent #${op.agentId} does not exist`,
        });
      }
      if (op.amount > s.available) {
        return push(s, {
          kind: op.kind,
          label: `${agent ? `Agent #${agent.id} ` : ""}charge ${fmtCents(op.amount)}`,
          amount: op.amount,
          requestId,
          status: "rejected",
          reason: op.amount > U32_MAX
            ? `amount ${op.amount.toLocaleString("en-US")} does not fit in u32`
            : `amount ${fmtCents(op.amount)} > available ${fmtCents(s.available)}`,
        });
      }
      if (agent && agent.spent + op.amount > agent.limit) {
        return push(s, {
          kind: op.kind,
          label: `Agent #${agent.id} charge ${fmtCents(op.amount)}`,
          amount: op.amount,
          requestId,
          status: "rejected",
          reason: `agent #${agent.id} spend ${fmtCents(agent.spent)} + ${fmtCents(op.amount)} > its limit ${fmtCents(agent.limit)}`,
        });
      }
      const next: WalletState = {
        ...s,
        available: s.available - op.amount,
        spent: s.spent + op.amount,
        charged: s.charged + op.amount,
        authorizedReal: s.authorizedReal + op.amount,
        nextId: s.nextId + 1,
        processedIds: recordId(s, requestId),
        lastRequest: { id: requestId, kind: op.kind, amount: op.amount, agentId: op.agentId },
        agents: agent
          ? s.agents.map((a) => (a.id === agent.id ? { ...a, spent: a.spent + op.amount } : a))
          : s.agents,
      };
      return push(next, {
        kind: op.kind,
        label: `${agent ? `Agent #${agent.id} ` : ""}charge ${fmtCents(op.amount)} · request #${requestId}`,
        amount: op.amount,
        requestId,
        status: "accepted",
        reason:
          op.amount === s.available
            ? `boundary: amount equals the entire available balance; spent + amount = budget`
            : `amount ≤ available ${fmtCents(s.available)}; spent becomes ${fmtCents(s.spent + op.amount)}`,
      });
    }
    case "refund": {
      if (op.amount > s.spent) {
        return push(s, {
          kind: "refund",
          label: `Refund ${fmtCents(op.amount)}`,
          amount: op.amount,
          requestId,
          status: "rejected",
          reason: `refund ${fmtCents(op.amount)} > total spent ${fmtCents(s.spent)} (cannot create money)`,
        });
      }
      const next: WalletState = {
        ...s,
        spent: s.spent - op.amount,
        available: s.available + op.amount,
        refunded: s.refunded + op.amount,
        authorizedReal: s.authorizedReal - op.amount,
        nextId: s.nextId + 1,
        processedIds: recordId(s, requestId),
        lastRequest: { id: requestId, kind: "refund", amount: op.amount },
      };
      return push(next, {
        kind: "refund",
        label: `Refund ${fmtCents(op.amount)} · request #${requestId}`,
        amount: op.amount,
        requestId,
        status: "accepted",
        reason: `refund ≤ spent ${fmtCents(s.spent)}; spent becomes ${fmtCents(s.spent - op.amount)}`,
      });
    }
    case "reserve": {
      if (op.amount > s.available) {
        return push(s, {
          kind: "reserve",
          label: `Reserve ${fmtCents(op.amount)}`,
          amount: op.amount,
          requestId,
          status: "rejected",
          reason: `amount ${fmtCents(op.amount)} > available ${fmtCents(s.available)}`,
        });
      }
      const next: WalletState = {
        ...s,
        available: s.available - op.amount,
        reserved: s.reserved + op.amount,
        nextId: s.nextId + 1,
        processedIds: recordId(s, requestId),
        lastRequest: { id: requestId, kind: "reserve", amount: op.amount },
      };
      return push(next, {
        kind: "reserve",
        label: `Reserve ${fmtCents(op.amount)} · request #${requestId}`,
        amount: op.amount,
        requestId,
        status: "accepted",
        reason: `reserved ${fmtCents(s.reserved + op.amount)}; available drops to ${fmtCents(s.available - op.amount)}`,
      });
    }
    case "commit": {
      if (op.amount > s.reserved) {
        return push(s, {
          kind: "commit",
          label: `Commit ${fmtCents(op.amount)}`,
          amount: op.amount,
          requestId,
          status: "rejected",
          reason: `amount ${fmtCents(op.amount)} > reserved ${fmtCents(s.reserved)}`,
        });
      }
      const next: WalletState = {
        ...s,
        reserved: s.reserved - op.amount,
        spent: s.spent + op.amount,
        charged: s.charged + op.amount,
        authorizedReal: s.authorizedReal + op.amount,
        nextId: s.nextId + 1,
        processedIds: recordId(s, requestId),
        lastRequest: { id: requestId, kind: "commit", amount: op.amount },
      };
      return push(next, {
        kind: "commit",
        label: `Commit reservation ${fmtCents(op.amount)} · request #${requestId}`,
        amount: op.amount,
        requestId,
        status: "accepted",
        reason: `reserved → ${fmtCents(s.reserved - op.amount)}, spent → ${fmtCents(s.spent + op.amount)}`,
      });
    }
    case "release": {
      if (op.amount > s.reserved) {
        return push(s, {
          kind: "release",
          label: `Release ${fmtCents(op.amount)}`,
          amount: op.amount,
          requestId,
          status: "rejected",
          reason: `amount ${fmtCents(op.amount)} > reserved ${fmtCents(s.reserved)}`,
        });
      }
      const next: WalletState = {
        ...s,
        reserved: s.reserved - op.amount,
        available: s.available + op.amount,
        nextId: s.nextId + 1,
        processedIds: recordId(s, requestId),
        lastRequest: { id: requestId, kind: "release", amount: op.amount },
      };
      return push(next, {
        kind: "release",
        label: `Release reservation ${fmtCents(op.amount)} · request #${requestId}`,
        amount: op.amount,
        requestId,
        status: "accepted",
        reason: `reserved → ${fmtCents(s.reserved - op.amount)}, available → ${fmtCents(s.available + op.amount)}`,
      });
    }
    default:
      return s;
  }
}

function labelFor(kind: Op["kind"], amount: number): string {
  switch (kind) {
    case "charge":
      return `Charge ${fmtCents(amount)}`;
    case "agent_charge":
      return `Agent charge ${fmtCents(amount)}`;
    case "refund":
      return `Refund ${fmtCents(amount)}`;
    case "reserve":
      return `Reserve ${fmtCents(amount)}`;
    case "commit":
      return `Commit ${fmtCents(amount)}`;
    case "release":
      return `Release ${fmtCents(amount)}`;
    default:
      return `Delegate ${fmtCents(amount)}`;
  }
}

/**
 * The naive wallet. It passes a conventional test suite built from typical
 * values, but it has four defects:
 *   1. overflow: spent + amount is computed as wrapping u32 before comparing
 *   2. no idempotency: a retried request id is applied again
 *   3. refunds are not bounded: refunding more than spent wraps spent and
 *      inflates the available balance
 *   4. delegated agents are not limited: an agent can exceed its sub-budget
 */
function applyNaive(s: WalletState, op: Op, requestId: number): WalletState {
  switch (op.kind) {
    case "delegate": {
      if (op.amount <= 0) {
        return push(s, { kind: "delegate", label: "Delegate budget", amount: op.amount, status: "rejected", reason: "amount must be positive" });
      }
      // Bug 4: no check that the sum of agent limits stays within the budget.
      const id = s.agents.length + 1;
      const next: WalletState = { ...s, agents: [...s.agents, { id, limit: op.amount, spent: 0 }] };
      return push(next, {
        kind: "delegate",
        label: `Delegate ${fmtCents(op.amount)} to agent #${id}`,
        amount: op.amount,
        status: "accepted",
        reason: `agent #${id} limit ${fmtCents(op.amount)} (naive: no check against the budget)`,
      });
    }
    case "charge":
    case "agent_charge": {
      if (op.amount <= 0) {
        return push(s, { kind: op.kind, label: labelFor(op.kind, op.amount), amount: op.amount, requestId, status: "rejected", reason: "amount must be positive" });
      }
      const agent = op.kind === "agent_charge" ? s.agents.find((a) => a.id === op.agentId) : undefined;
      if (op.kind === "agent_charge" && !agent) {
        return push(s, { kind: op.kind, label: `Agent charge ${fmtCents(op.amount)}`, amount: op.amount, requestId, status: "rejected", reason: `agent #${op.agentId} does not exist` });
      }
      // Bug 1: wrapping addition before the budget comparison.
      const wrapped = u32(s.spent + op.amount);
      if (wrapped > s.budget) {
        return push(s, {
          kind: op.kind,
          label: `${agent ? `Agent #${agent.id} ` : ""}charge ${fmtCents(op.amount)} · request #${requestId}`,
          amount: op.amount,
          requestId,
          status: "rejected",
          reason: `wrapped spent + amount = ${wrapped} > budget ${s.budget}`,
        });
      }
      // Bug 2: no duplicate check; the same request id can be applied again.
      // Bug 4: no per-agent limit check.
      const next: WalletState = {
        ...s,
        spent: wrapped,
        available: u32(s.available - op.amount),
        charged: s.charged + op.amount,
        authorizedReal: s.authorizedReal + op.amount,
        nextId: s.nextId + 1,
        processedIds: [...s.processedIds, requestId],
        lastRequest: { id: requestId, kind: op.kind, amount: op.amount, agentId: op.agentId },
        agents: agent ? s.agents.map((a) => (a.id === agent.id ? { ...a, spent: a.spent + op.amount } : a)) : s.agents,
      };
      const overflowed = s.spent + op.amount > U32_MAX;
      return push(next, {
        kind: op.kind,
        label: `${agent ? `Agent #${agent.id} ` : ""}charge ${fmtCents(op.amount)} · request #${requestId}`,
        amount: op.amount,
        requestId,
        status: "accepted",
        reason: overflowed
          ? `wrapped spent + amount = ${wrapped} ≤ budget ${s.budget} → accepted (overflow bypass)`
          : `wrapped spent + amount = ${wrapped} ≤ budget ${s.budget}`,
      });
    }
    case "refund": {
      if (op.amount <= 0) {
        return push(s, { kind: "refund", label: "Refund", amount: op.amount, requestId, status: "rejected", reason: "amount must be positive" });
      }
      // Bug 3: no check that amount ≤ spent; subtracting wraps u32.
      const next: WalletState = {
        ...s,
        spent: u32(s.spent - op.amount),
        available: u32(s.available + op.amount),
        refunded: s.refunded + op.amount,
        authorizedReal: s.authorizedReal - op.amount,
        nextId: s.nextId + 1,
        processedIds: [...s.processedIds, requestId],
        lastRequest: { id: requestId, kind: "refund", amount: op.amount },
      };
      return push(next, {
        kind: "refund",
        label: `Refund ${fmtCents(op.amount)} · request #${requestId}`,
        amount: op.amount,
        requestId,
        status: "accepted",
        reason: `naive refund: spent wraps to ${next.spent}, available ${s.available} → ${next.available}`,
      });
    }
    case "reserve": {
      if (op.amount > s.available) {
        return push(s, { kind: "reserve", label: `Reserve ${fmtCents(op.amount)}`, amount: op.amount, requestId, status: "rejected", reason: `amount ${fmtCents(op.amount)} > available ${fmtCents(s.available)}` });
      }
      const next: WalletState = { ...s, available: s.available - op.amount, reserved: s.reserved + op.amount, nextId: s.nextId + 1, processedIds: [...s.processedIds, requestId], lastRequest: { id: requestId, kind: "reserve", amount: op.amount } };
      return push(next, { kind: "reserve", label: `Reserve ${fmtCents(op.amount)} · request #${requestId}`, amount: op.amount, requestId, status: "accepted", reason: `reserved ${fmtCents(s.reserved + op.amount)}` });
    }
    case "commit": {
      if (op.amount > s.reserved) {
        return push(s, { kind: "commit", label: `Commit ${fmtCents(op.amount)}`, amount: op.amount, requestId, status: "rejected", reason: `amount ${fmtCents(op.amount)} > reserved ${fmtCents(s.reserved)}` });
      }
      const next: WalletState = { ...s, reserved: s.reserved - op.amount, spent: s.spent + op.amount, charged: s.charged + op.amount, authorizedReal: s.authorizedReal + op.amount, nextId: s.nextId + 1, processedIds: [...s.processedIds, requestId], lastRequest: { id: requestId, kind: "commit", amount: op.amount } };
      return push(next, { kind: "commit", label: `Commit reservation ${fmtCents(op.amount)} · request #${requestId}`, amount: op.amount, requestId, status: "accepted", reason: `reserved → ${fmtCents(s.reserved - op.amount)}` });
    }
    case "release": {
      if (op.amount > s.reserved) {
        return push(s, { kind: "release", label: `Release ${fmtCents(op.amount)}`, amount: op.amount, requestId, status: "rejected", reason: `amount ${fmtCents(op.amount)} > reserved ${fmtCents(s.reserved)}` });
      }
      const next: WalletState = { ...s, reserved: s.reserved - op.amount, available: s.available + op.amount, nextId: s.nextId + 1, processedIds: [...s.processedIds, requestId], lastRequest: { id: requestId, kind: "release", amount: op.amount } };
      return push(next, { kind: "release", label: `Release reservation ${fmtCents(op.amount)} · request #${requestId}`, amount: op.amount, requestId, status: "accepted", reason: `reserved → ${fmtCents(s.reserved - op.amount)}` });
    }
    default:
      return s;
  }
}

/**
 * The conventional test suite for the wallet. Both the naive and the verified
 * wallet pass all of these; they are typical values only.
 */
export const WALLET_TESTS: { name: string; run: (mode: Mode) => boolean }[] = [
  { name: "charge $30 from a fresh $100 budget", run: (m) => apply(initialState(m), { kind: "charge", amount: 3000 }).available === 7000 },
  { name: "charge $100 exactly (boundary)", run: (m) => apply(initialState(m), { kind: "charge", amount: 10000 }).available === 0 },
  { name: "charge $100.01 is rejected", run: (m) => apply(initialState(m), { kind: "charge", amount: 10001 }).txs[0].status === "rejected" },
  { name: "two charges of $40 and $50 leave $10", run: (m) => { let s = apply(initialState(m), { kind: "charge", amount: 4000 }); s = apply(s, { kind: "charge", amount: 5000 }); return s.available === 1000; } },
  { name: "a $20 charge can be refunded in full", run: (m) => { let s = apply(initialState(m), { kind: "charge", amount: 2000 }); s = apply(s, { kind: "refund", amount: 2000 }); return s.available === 10000; } },
  { name: "refund after a $10 charge restores the balance", run: (m) => { let s = apply(initialState(m), { kind: "charge", amount: 1000 }); s = apply(s, { kind: "refund", amount: 500 }); return s.available === 9500; } },
  { name: "reserve $40 then charge $60 exactly", run: (m) => { let s = apply(initialState(m), { kind: "reserve", amount: 4000 }); s = apply(s, { kind: "charge", amount: 6000 }); return s.txs[1].status === "accepted" && s.available === 0; } },
  { name: "reserve $40 leaves $60 available", run: (m) => { const s = apply(initialState(m), { kind: "reserve", amount: 4000 }); return s.available === 6000 && s.reserved === 4000; } },
  { name: "commit a $40 reservation", run: (m) => { let s = apply(initialState(m), { kind: "reserve", amount: 4000 }); s = apply(s, { kind: "commit", amount: 4000 }); return s.spent === 4000 && s.reserved === 0; } },
  { name: "release a $40 reservation", run: (m) => { let s = apply(initialState(m), { kind: "reserve", amount: 4000 }); s = apply(s, { kind: "release", amount: 4000 }); return s.available === 10000 && s.reserved === 0; } },
  { name: "delegate $20 then spend $15", run: (m) => { let s = apply(initialState(m), { kind: "delegate", amount: 2000 }); s = apply(s, { kind: "agent_charge", amount: 1500, agentId: 1 }); return s.available === 8500 && s.agents[0].spent === 1500; } },
  { name: "a $101 charge from $100 is rejected", run: (m) => apply(initialState(m), { kind: "charge", amount: 10100 }).txs[0].status === "rejected" },
];

/** Sequences that break the naive wallet. Each step is an action label + applier. */
export type Scenario = {
  id: string;
  title: string;
  blurb: string;
  steps: { label: string; run: (s: WalletState) => WalletState }[];
};

export const SCENARIOS: Scenario[] = [
  {
    id: "overflow",
    title: "Overflow bypass",
    blurb: "Spend all $100, then send an amount near 2^32 cents. The naive check wraps and grants it.",
    steps: [
      { label: "Charge $100.00", run: (s) => apply(s, { kind: "charge", amount: 10000 }) },
      { label: "Charge $42,949,572.96 (wraps the u32 sum)", run: (s) => apply(s, { kind: "charge", amount: 4294957296 }) },
    ],
  },
  {
    id: "duplicate",
    title: "Duplicate request",
    blurb: "A retried request id is charged twice by the naive wallet; the verified wallet treats it as a no-op.",
    steps: [
      { label: "Charge $30.00 · request #1", run: (s) => apply(s, { kind: "charge", amount: 3000, requestId: 1 }) },
      { label: "Retry request #1", run: (s) => apply(s, { kind: "charge", amount: 3000, requestId: 1 }) },
    ],
  },
  {
    id: "refund",
    title: "Refund more than was spent",
    blurb: "After a $30 charge, refund $50. The naive wallet wraps spent below zero and invents $20.",
    steps: [
      { label: "Charge $30.00", run: (s) => apply(s, { kind: "charge", amount: 3000 }) },
      { label: "Refund $50.00", run: (s) => apply(s, { kind: "refund", amount: 5000 }) },
    ],
  },
  {
    id: "delegation",
    title: "Runaway sub-agent",
    blurb: "Delegate two sub-budgets that together exceed the wallet, then let agent #1 overspend its limit.",
    steps: [
      { label: "Delegate $60.00 to agent #1", run: (s) => apply(s, { kind: "delegate", amount: 6000 }) },
      { label: "Delegate $60.00 to agent #2", run: (s) => apply(s, { kind: "delegate", amount: 6000 }) },
      { label: "Agent #1 charges $80.00", run: (s) => apply(s, { kind: "agent_charge", amount: 8000, agentId: 1 }) },
    ],
  },
];
