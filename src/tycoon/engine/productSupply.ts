import { BALANCE } from "@/tycoon/balance";

export type ProductProductionMode = "inhouse" | "outsource";

export const TARGET_STOCK_PRESETS = [32, 64, 96] as const;

export type ProductDemandInput = {
  playerShare: number;
  products?: number;
  marketDemand: number;
  price: number;
  profile?: "broad" | "niche";
  pandemicBoost?: boolean;
  areaDelta?: number;
};

export type ProductSaleInput = {
  stock: number;
  weeklyDemand: number;
  grossRevenue: number;
  mode: ProductProductionMode;
  outsourceMarginMul: number;
};

export type ProductSaleResult = {
  soldFromStock: number;
  soldOutsourced: number;
  soldTotal: number;
  nextStock: number;
  revenue: number;
  stockout: boolean;
};

function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// A weak market is more sensitive to markups. Discounting still helps recover share.
function demandAtPrice(price: number, areaDelta?: number) {
  const safePrice = Number.isFinite(price) ? price : 100;
  const normal = clampNumber(1.15 - (safePrice - 80) * 0.004, 0.65, 1.25);
  if (areaDelta === undefined || safePrice <= 100) return normal;
  const rules = BALANCE.areaDemand;
  const market = clampNumber(areaDelta / rules.maxSwing, -1, 1);
  const sensitivity = rules.premiumSensitivity - market * rules.sensitivityRange;
  return normal * (1 - sensitivity * clampNumber((safePrice - 100) / 100, 0, 0.6));
}

export function quoteVolume({
  playerShare,
  products = 1,
  marketDemand,
  price,
  profile,
  pandemicBoost = false,
  areaDelta,
}: ProductDemandInput) {
  if (!Number.isFinite(playerShare) || playerShare < 0.005)
    return { weeklyDemand: 0, revenueVolume: 1 };
  // The zero threshold belongs to the company, even for a 0.01% share split three ways.
  const safeShare = Math.max(1, playerShare / Math.max(1, products));
  const safeMarket = Math.max(20, Number.isFinite(marketDemand) ? marketDemand : 20);
  const profileVolMul = profile === "broad" ? 1.15 : profile === "niche" ? 0.85 : 1;
  const priceFactor = demandAtPrice(price, areaDelta);
  const pandemicMul = pandemicBoost ? 1.25 : 1;
  const scale = ((safeShare * safeMarket) / 120) * profileVolMul;
  if (areaDelta === undefined)
    return {
      weeklyDemand: Math.max(2, Math.round(scale * priceFactor * pandemicMul)),
      revenueVolume: 1,
    };
  // Give an emerging market two units at list price. A high markup can lose one.
  // A unit sold is worth the same at a fixed price regardless of the rounding
  // threshold crossed that week. Never pay the full markup on lost units.
  const reference = Math.max(2, scale * demandAtPrice(100));
  const weeklyDemand = Math.max(1, Math.round((reference * priceFactor) / demandAtPrice(100)));
  return { weeklyDemand, revenueVolume: weeklyDemand / reference };
}

export function estimateWeeklyDemand(input: ProductDemandInput) {
  return quoteVolume(input).weeklyDemand;
}

export function calculateProductSale({
  stock,
  weeklyDemand,
  grossRevenue,
  mode,
  outsourceMarginMul,
}: ProductSaleInput): ProductSaleResult {
  const safeStock = Math.max(0, Math.floor(Number.isFinite(stock) ? stock : 0));
  const demand = Math.max(0, Math.floor(Number.isFinite(weeklyDemand) ? weeklyDemand : 0));
  if (!demand) {
    return {
      soldFromStock: 0,
      soldOutsourced: 0,
      soldTotal: 0,
      nextStock: safeStock,
      revenue: 0,
      stockout: false,
    };
  }
  const safeGross = Math.max(0, Number.isFinite(grossRevenue) ? grossRevenue : 0);
  const marginMul = clampNumber(
    Number.isFinite(outsourceMarginMul) ? outsourceMarginMul : 0.62,
    0,
    1,
  );

  if (mode === "inhouse") {
    const soldFromStock = Math.min(safeStock, demand);
    const revenue = soldFromStock > 0 ? Math.round((safeGross * soldFromStock) / demand) : 0;
    return {
      soldFromStock,
      soldOutsourced: 0,
      soldTotal: soldFromStock,
      nextStock: safeStock - soldFromStock,
      revenue,
      stockout: soldFromStock === 0,
    };
  }

  // Outsource mode consumes any physical stock first at 100% margin, then buys remaining volume.
  const soldFromStock = Math.min(safeStock, demand);
  const soldOutsourced = demand - soldFromStock;
  const revenue = Math.round(
    safeGross * (soldFromStock / demand) + safeGross * (soldOutsourced / demand) * marginMul,
  );
  return {
    soldFromStock,
    soldOutsourced,
    soldTotal: demand,
    nextStock: safeStock - soldFromStock,
    revenue,
    stockout: false,
  };
}

export function needsReplenishment(
  product: { productionMode?: ProductProductionMode; stock?: number; targetStock?: number },
  hasLotInPipeline: boolean,
): boolean {
  if ((product.productionMode ?? "inhouse") !== "inhouse") return false;
  if (hasLotInPipeline) return false;
  const stock = Number.isFinite(product.stock) ? product.stock! : 0;
  const target = Number.isFinite(product.targetStock) ? product.targetStock! : 32;
  return stock < target;
}
