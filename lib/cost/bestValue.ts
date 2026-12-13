import { money } from "../format";

export interface Candidate {
  id: string;
  shortName: string;
  /** Midpoint 5-year total. Null when we couldn't price the car. */
  total: number | null;
  reliability: number;
  hasRiskFlags: boolean;
}

export interface BestValue {
  id: string;
  reason: string;
  savings: number;
}

/**
 * Lowest 5-year cost wins. If another car is within $300 of the cheapest (noise,
 * given the ranges) and more reliable, it wins instead. The $300 window is
 * always measured from the cheapest car, so the pick doesn't depend on the order
 * cars were added. Only cars we fully priced are eligible, and we need at least
 * two to call anything "best".
 */
export function pickBestValue(cars: Candidate[]): BestValue | null {
  const priced = cars.filter((c): c is Candidate & { total: number } => c.total !== null);
  if (priced.length < 2) return null;

  const byCost = [...priced].sort((a, b) => a.total - b.total || b.reliability - a.reliability || a.id.localeCompare(b.id));
  const cheapest = byCost[0];
  const winner = byCost
    .filter((c) => c.total - cheapest.total <= 300)
    .reduce((best, c) => (c.reliability > best.reliability ? c : best), cheapest);
  const mostReliable = priced.every((c) => c.id === winner.id || c.reliability < winner.reliability);

  let savings = 0;
  const parts: string[] = [];
  if (winner.id !== cheapest.id) {
    parts.push(`About the same 5-year cost as the ${cheapest.shortName}, but more reliable`);
  } else {
    const runnerUp = byCost[1];
    savings = runnerUp.total - winner.total;
    if (savings >= 100) {
      parts.push(`Lowest 5-year cost, about ${money(Math.round(savings / 50) * 50)} less than the ${runnerUp.shortName}`);
      if (mostReliable) parts.push("and the most reliable of the group");
    } else if (winner.reliability > runnerUp.reliability) {
      parts.push(`About the same 5-year cost as the ${runnerUp.shortName}, but more reliable`);
    } else {
      parts.push(`Lowest 5-year cost, though the ${runnerUp.shortName} is within ${money(100)}`);
    }
  }
  if (parts.length === 1 && !winner.hasRiskFlags && priced.some((c) => c.hasRiskFlags)) parts.push("with no known big-ticket problems");

  return { id: winner.id, savings, reason: parts.join(", ") + "." };
}
