import type { ComparableListing } from "./model";

export interface PriceAssessment {
  comparableCount: number;
  suggestedPrice: number | null;
  low: number | null;
  high: number | null;
  evidence: ComparableListing[];
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle];
  return (sorted[middle - 1] + sorted[middle]) / 2;
}

export function assessPrice(comparables: ComparableListing[], currency: string): PriceAssessment {
  const evidence = comparables.filter(
    (item) =>
      item.title.trim().length > 0 &&
      item.currency === currency &&
      Number.isFinite(item.price) &&
      item.price > 0,
  );
  const prices = evidence.map((item) => item.price);

  if (prices.length < 2) {
    return {
      comparableCount: prices.length,
      suggestedPrice: null,
      low: prices.length === 1 ? prices[0] : null,
      high: prices.length === 1 ? prices[0] : null,
      evidence,
    };
  }

  return {
    comparableCount: prices.length,
    suggestedPrice: median(prices),
    low: Math.min(...prices),
    high: Math.max(...prices),
    evidence,
  };
}
