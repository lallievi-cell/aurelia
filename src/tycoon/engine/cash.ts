import { createEmptyLedger, finalizeLedger, type WeekLedger } from "@/tycoon/ledger";

export type CashKind = "batches" | "commerce" | "licenses" | "goals" | "grants" |
  "payroll" | "upkeep" | "materials" | "penalties" | "research" | "interest" |
  "staff" | "event" | "capex" | "assetSale" | "loanDraw" | "loanRepayment" | "equity" | "rescue" | "customerAdvance" | "invoiceCollection";

export type CashEntry = { week: number; kind: CashKind; amount: number };
export type CashState = { cash: number; week: number; pendingCash?: CashEntry[]; pendingBatchRevenue?: number };

export function postCash(g: CashState, kind: CashKind, amount: number) {
  if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(g.cash + amount))
    throw new Error("Invalid cash transaction: " + kind);
  if (!amount) return;
  g.cash += amount;
  (g.pendingCash ??= []).push({ week: g.week, kind, amount });
}

export function operationalRevenue(ledger: WeekLedger): number {
  return ledger.revenue.batches + ledger.revenue.commerce + ledger.revenue.licenses;
}

export function summarizeCash(g: CashState, openingCash: number): WeekLedger {
  const ledger = createEmptyLedger(g.week, openingCash);
  const flows = { investing: 0, financing: 0, operating: 0, total: 0, reconciliation: 0 };
  const entries = g.pendingCash ?? [];
  for (const {kind, amount} of entries) {
    switch (kind) {
      case "batches": case "commerce": case "licenses": case "goals": case "grants":
        ledger.revenue[kind] += amount; break;
      case "payroll": case "upkeep": case "materials": case "penalties": case "research": case "interest":
        ledger.expenses[kind] -= amount; break;
      case "customerAdvance": case "invoiceCollection": break;
      case "staff": case "event":
        ledger.expenses.other = (ledger.expenses.other ?? 0) - amount; break;
      case "capex": case "assetSale": flows.investing += amount; continue;
      case "loanDraw": case "loanRepayment": case "equity": case "rescue":
        flows.financing += amount; continue;
    }
    flows.operating += amount;
  }
  ledger.revenue.batches += g.pendingBatchRevenue ?? 0;
  flows.total = flows.operating + flows.investing + flows.financing;
  flows.reconciliation = g.cash - openingCash - flows.total;
  ledger.cashFlow = flows;
  ledger.cashStart = openingCash;
  ledger.transactions = entries.slice();
  return finalizeLedger(ledger, g.cash);
}
