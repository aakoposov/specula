export const products = [
  { id: 1, name: "Sony WH-1000XM5 Headphones", category: "Electronics", sku: "SNY-WH1000XM5", ourPrice: 279.99, avgCompetitorPrice: 299.49, minCompetitorPrice: 259.00, maxCompetitorPrice: 349.99, optimalPrice: 289.99, margin: 38, trend: "up", stock: 142 },
  { id: 2, name: "Apple AirPods Pro (2nd Gen)", category: "Electronics", sku: "APL-APP2G", ourPrice: 229.99, avgCompetitorPrice: 219.00, minCompetitorPrice: 199.00, maxCompetitorPrice: 249.99, optimalPrice: 224.99, margin: 42, trend: "down", stock: 87 },
  { id: 3, name: "Samsung 65\" QLED 4K TV", category: "Electronics", sku: "SAM-65QLED", ourPrice: 1099.99, avgCompetitorPrice: 1149.00, minCompetitorPrice: 979.00, maxCompetitorPrice: 1299.00, optimalPrice: 1129.99, margin: 29, trend: "up", stock: 23 },
  { id: 4, name: "Dyson V15 Detect Vacuum", category: "Home Appliances", sku: "DYS-V15D", ourPrice: 649.99, avgCompetitorPrice: 679.00, minCompetitorPrice: 599.00, maxCompetitorPrice: 729.99, optimalPrice: 669.99, margin: 31, trend: "stable", stock: 56 },
  { id: 5, name: "Nike Air Max 270", category: "Footwear", sku: "NKE-AM270", ourPrice: 119.99, avgCompetitorPrice: 129.99, minCompetitorPrice: 99.99, maxCompetitorPrice: 149.99, optimalPrice: 124.99, margin: 55, trend: "up", stock: 312 },
  { id: 6, name: "Instant Pot Duo 7-in-1", category: "Kitchen", sku: "INS-DUO7", ourPrice: 79.99, avgCompetitorPrice: 89.99, minCompetitorPrice: 69.99, maxCompetitorPrice: 99.99, optimalPrice: 84.99, margin: 44, trend: "stable", stock: 198 },
  { id: 7, name: "iPad Air 5th Generation", category: "Electronics", sku: "APL-IPA5G", ourPrice: 599.99, avgCompetitorPrice: 579.00, minCompetitorPrice: 549.00, maxCompetitorPrice: 629.99, optimalPrice: 589.99, margin: 22, trend: "down", stock: 64 },
  { id: 8, name: "Levi's 501 Original Jeans", category: "Clothing", sku: "LVS-501OJ", ourPrice: 69.99, avgCompetitorPrice: 74.99, minCompetitorPrice: 59.99, maxCompetitorPrice: 89.99, optimalPrice: 72.99, margin: 61, trend: "stable", stock: 445 },
  { id: 9, name: "KitchenAid Stand Mixer", category: "Kitchen", sku: "KAD-STMX", ourPrice: 379.99, avgCompetitorPrice: 399.99, minCompetitorPrice: 349.99, maxCompetitorPrice: 449.99, optimalPrice: 389.99, margin: 36, trend: "up", stock: 38 },
  { id: 10, name: "Fitbit Charge 6", category: "Wearables", sku: "FBT-CH6", ourPrice: 139.99, avgCompetitorPrice: 149.99, minCompetitorPrice: 129.99, maxCompetitorPrice: 169.99, optimalPrice: 144.99, margin: 48, trend: "down", stock: 211 },
];

export const competitors = [
  { id: 1, name: "Amazon", logo: "AMZ", color: "#FF9900", marketShare: 38.7, avgPriceDiff: -3.2, products: 10, lastUpdated: "2 min ago" },
  { id: 2, name: "Walmart", logo: "WMT", color: "#0071CE", marketShare: 21.3, avgPriceDiff: 1.8, products: 9, lastUpdated: "5 min ago" },
  { id: 3, name: "Best Buy", logo: "BBY", color: "#003087", marketShare: 12.1, avgPriceDiff: 4.5, products: 8, lastUpdated: "12 min ago" },
  { id: 4, name: "Target", logo: "TGT", color: "#CC0000", marketShare: 9.4, avgPriceDiff: 2.1, products: 7, lastUpdated: "8 min ago" },
  { id: 5, name: "Costco", logo: "CST", color: "#005DAA", marketShare: 7.2, avgPriceDiff: -1.4, products: 6, lastUpdated: "15 min ago" },
];

export const competitorPrices: Record<number, Record<string, number>> = {
  1: { Amazon: 269.99, Walmart: 289.99, "Best Buy": 299.99, Target: 309.99, Costco: 259.00 },
  2: { Amazon: 199.00, Walmart: 219.99, "Best Buy": 229.99, Target: 239.99, Costco: 209.00 },
  3: { Amazon: 1049.99, Walmart: 1099.99, "Best Buy": 1149.99, Target: 1199.00, Costco: 979.00 },
  4: { Amazon: 599.00, Walmart: 649.99, "Best Buy": 679.99, Target: 699.99, Costco: 629.00 },
  5: { Amazon: 99.99, Walmart: 119.99, "Best Buy": 129.99, Target: 139.99, Costco: 109.99 },
  6: { Amazon: 79.99, Walmart: 89.99, "Best Buy": 99.99, Target: 84.99, Costco: 69.99 },
  7: { Amazon: 549.00, Walmart: 579.99, "Best Buy": 599.99, Target: 619.99, Costco: 569.00 },
  8: { Amazon: 59.99, Walmart: 69.99, "Best Buy": 79.99, Target: 74.99, Costco: 64.99 },
  9: { Amazon: 369.99, Walmart: 399.99, "Best Buy": 419.99, Target: 399.99, Costco: 349.99 },
  10: { Amazon: 129.99, Walmart: 149.99, "Best Buy": 159.99, Target: 154.99, Costco: 139.99 },
};

export const priceHistory = [
  { date: "Nov 1", ourPrice: 279.99, amazon: 289.99, walmart: 299.99, bestBuy: 319.99 },
  { date: "Nov 5", ourPrice: 275.00, amazon: 279.99, walmart: 299.99, bestBuy: 309.99 },
  { date: "Nov 10", ourPrice: 275.00, amazon: 259.99, walmart: 289.99, bestBuy: 299.99 },
  { date: "Nov 15", ourPrice: 269.99, amazon: 259.99, walmart: 279.99, bestBuy: 299.99 },
  { date: "Nov 20", ourPrice: 269.99, amazon: 265.00, walmart: 275.00, bestBuy: 289.99 },
  { date: "Nov 25", ourPrice: 259.99, amazon: 249.99, walmart: 269.99, bestBuy: 279.99 },
  { date: "Dec 1", ourPrice: 259.99, amazon: 259.99, walmart: 269.99, bestBuy: 279.99 },
  { date: "Dec 5", ourPrice: 269.99, amazon: 269.99, walmart: 279.99, bestBuy: 289.99 },
  { date: "Dec 10", ourPrice: 279.99, amazon: 275.00, walmart: 289.99, bestBuy: 299.99 },
  { date: "Dec 15", ourPrice: 279.99, amazon: 269.99, walmart: 289.99, bestBuy: 299.99 },
  { date: "Dec 20", ourPrice: 279.99, amazon: 265.99, walmart: 285.99, bestBuy: 295.99 },
  { date: "Dec 25", ourPrice: 289.99, amazon: 279.99, walmart: 299.99, bestBuy: 309.99 },
  { date: "Jan 1", ourPrice: 279.99, amazon: 269.99, walmart: 289.99, bestBuy: 299.99 },
];

export const dashboardKPIs = {
  totalProducts: 10,
  avgPriceDiff: 3.7,
  potentialRevenue: 48320,
  alertsToday: 7,
  marketPosition: "competitive",
  priceWins: 6,
  priceLosses: 4,
  revenueGrowth: 12.4,
};

export const categoryBreakdown = [
  { name: "Electronics", products: 4, avgMargin: 32.75, competitiveness: 78 },
  { name: "Home Appliances", products: 1, avgMargin: 31, competitiveness: 82 },
  { name: "Footwear", products: 1, avgMargin: 55, competitiveness: 91 },
  { name: "Kitchen", products: 2, avgMargin: 40, competitiveness: 85 },
  { name: "Clothing", products: 1, avgMargin: 61, competitiveness: 88 },
  { name: "Wearables", products: 1, avgMargin: 48, competitiveness: 76 },
];

export const weeklyRevenue = [
  { week: "W1 Jan", actual: 42300, predicted: 44100, target: 45000 },
  { week: "W2 Jan", actual: 45600, predicted: 46200, target: 45000 },
  { week: "W3 Jan", actual: 41200, predicted: 43800, target: 45000 },
  { week: "W4 Jan", actual: 48900, predicted: 47500, target: 45000 },
  { week: "W1 Feb", actual: 46200, predicted: 47800, target: 47000 },
  { week: "W2 Feb", actual: 49800, predicted: 50100, target: 47000 },
  { week: "W3 Feb", actual: 51200, predicted: 51800, target: 47000 },
  { week: "W4 Feb", actual: 53400, predicted: 52600, target: 47000 },
];

export const priceAlerts = [
  { id: 1, product: "Apple AirPods Pro (2nd Gen)", competitor: "Amazon", type: "undercut", ourPrice: 229.99, theirPrice: 199.00, diff: -13.5, time: "5 min ago", severity: "high" },
  { id: 2, product: "Sony WH-1000XM5 Headphones", competitor: "Walmart", type: "opportunity", ourPrice: 279.99, theirPrice: 289.99, diff: 3.6, time: "12 min ago", severity: "low" },
  { id: 3, product: "Samsung 65\" QLED 4K TV", competitor: "Best Buy", type: "undercut", ourPrice: 1099.99, theirPrice: 1049.99, diff: -4.5, time: "28 min ago", severity: "medium" },
  { id: 4, product: "Fitbit Charge 6", competitor: "Amazon", type: "undercut", ourPrice: 139.99, theirPrice: 129.99, diff: -7.1, time: "1 hr ago", severity: "medium" },
  { id: 5, product: "Nike Air Max 270", competitor: "Target", type: "opportunity", ourPrice: 119.99, theirPrice: 139.99, diff: 16.7, time: "2 hr ago", severity: "low" },
  { id: 6, product: "iPad Air 5th Generation", competitor: "Amazon", type: "undercut", ourPrice: 599.99, theirPrice: 549.00, diff: -8.5, time: "3 hr ago", severity: "high" },
  { id: 7, product: "KitchenAid Stand Mixer", competitor: "Costco", type: "opportunity", ourPrice: 379.99, theirPrice: 399.99, diff: 5.3, time: "4 hr ago", severity: "low" },
];

export const marketTrends = [
  { month: "Aug", electronics: 4.2, appliances: 2.1, clothing: -1.3, footwear: 3.5 },
  { month: "Sep", electronics: 3.8, appliances: 2.5, clothing: -0.8, footwear: 4.1 },
  { month: "Oct", electronics: 5.1, appliances: 3.2, clothing: 0.5, footwear: 2.9 },
  { month: "Nov", electronics: 8.3, appliances: 4.7, clothing: 3.2, footwear: 5.6 },
  { month: "Dec", electronics: 12.4, appliances: 6.1, clothing: 8.7, footwear: 7.2 },
  { month: "Jan", electronics: 3.1, appliances: 1.9, clothing: -2.1, footwear: 1.4 },
  { month: "Feb", electronics: 4.5, appliances: 2.8, clothing: 1.2, footwear: 3.0 },
  { month: "Mar", electronics: 5.8, appliances: 3.4, clothing: 2.5, footwear: 4.2 },
];

export const predictionFactors = [
  { factor: "Competitor Pricing", impact: 78, direction: "neutral" },
  { factor: "Demand Elasticity", impact: 65, direction: "positive" },
  { factor: "Seasonal Trends", impact: 54, direction: "positive" },
  { factor: "Stock Levels", impact: 42, direction: "neutral" },
  { factor: "Historical Sales", impact: 88, direction: "positive" },
  { factor: "Market Share", impact: 35, direction: "negative" },
];
