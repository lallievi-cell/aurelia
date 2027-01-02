import { BALANCE } from "@/tycoon/balance";
import type { Game, Product } from "@/tycoon/model";
import type { ProductSaleResult } from "@/tycoon/engine/productSupply";

const shortages = ["no-analyst", "checks", "queued", "making", "scrap", "stock"] as const;
type Shortage = (typeof shortages)[number];

// One closing snapshot per product. Do not infer historical demand from today's
// list price, staffing, market share, or the state of the next replenishment.
export type SaleReceipt = {
  week: number;
  price: number;
  share: number;
  reference: number;
  requested: number;
  stockBefore: number;
  fromStock: number;
  external: number;
  revenue: number;
  shortage?: Shortage;
};

function shortageAtClose(g: Game, previous: Game, id: string): Shortage {
  const job = g.jobs.find((j) => j.ownProductId === id && j.done < j.batches);
  if (!job) return "stock";
  if (job.scrap > (previous.jobs.find((j) => j.id === job.id)?.scrap ?? 0)) return "scrap";
  if (job.status === "queued") return "queued";
  if (job.step !== "rilascio") return "making";
  const labs = g.rooms.filter((r) => r.type === "qc");
  if (
    labs.length &&
    !g.productionReport?.qcCapacity &&
    !labs.some((r) => g.staff.some((s) => s.role === "qa" && s.roomId === r.id))
  )
    return "no-analyst";
  return "checks";
}

export function saleReceipt(
  g: Game,
  previous: Game,
  product: Product,
  sale: ProductSaleResult & { weeklyDemand: number },
  reference: number,
  share: number,
): SaleReceipt {
  return {
    week: g.week,
    price: product.price,
    share,
    reference,
    requested: sale.weeklyDemand,
    stockBefore: sale.nextStock + sale.soldFromStock,
    fromStock: sale.soldFromStock,
    external: sale.soldOutsourced,
    revenue: sale.revenue,
    ...(sale.soldTotal < sale.weeklyDemand
      ? { shortage: shortageAtClose(g, previous, product.id) }
      : {}),
  };
}

export function validReceipt(product: Product, week: number) {
  const sale = product.lastSale;
  if (
    !sale ||
    sale.week !== week ||
    product.salesWeek !== week ||
    !Number.isFinite(sale.share) ||
    sale.share < 0 ||
    sale.share > 100 ||
    !Number.isInteger(sale.price) ||
    sale.price < 70 ||
    sale.price > BALANCE.ownProduct.formulationMaxPrice
  )
    return false;
  const { reference, requested, stockBefore, fromStock, external, revenue, shortage } = sale;
  if (
    ![reference, requested, stockBefore, fromStock, external, revenue].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    )
  )
    return false;
  const sold = fromStock + external;
  return (
    requested === product.weeklyDemand &&
    sold === product.lastSold &&
    (requested === 0) === (reference === 0) &&
    (sold > 0 || revenue === 0) &&
    fromStock === Math.min(stockBefore, requested) &&
    (sold === requested
      ? shortage === undefined
      : sold < requested &&
        external === 0 &&
        shortage !== undefined &&
        shortages.includes(shortage))
  );
}
