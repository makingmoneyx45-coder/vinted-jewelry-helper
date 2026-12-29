import { describe, expect, it } from "vitest";
import type { ComparableListing } from "./model";
import { createListingDraft, getImprovementIdeas } from "./listingText";
import { assessPrice } from "./pricing";
import { createEmptyItem } from "./model";

function comparable(price: number, id = String(price)): ComparableListing {
  return { id, title: `Listing ${id}`, price, currency: "EUR", sourceUrl: "", observedAt: "" };
}

describe("assessPrice", () => {
  it("does not suggest a price without at least two valid manual comparisons", () => {
    expect(assessPrice([], "EUR").suggestedPrice).toBeNull();
    expect(assessPrice([comparable(20)], "EUR").suggestedPrice).toBeNull();
    expect(assessPrice([comparable(20)], "EUR").low).toBe(20);
  });

  it("uses the median and reports the observed price range for an even sample", () => {
    const result = assessPrice([comparable(25), comparable(40), comparable(30), comparable(10)], "EUR");
    expect(result).toMatchObject({
      comparableCount: 4,
      suggestedPrice: 27.5,
      low: 10,
      high: 40,
    });
  });

  it("ignores zero, negative, and non-finite prices rather than treating them as evidence", () => {
    const result = assessPrice([comparable(30), comparable(0), comparable(-4), comparable(Number.NaN)], "EUR");
    expect(result.comparableCount).toBe(1);
    expect(result.suggestedPrice).toBeNull();
  });

  it("requires a labeled comparable as well as a positive price", () => {
    const unlabeled = { ...comparable(35), title: "  " };
    const result = assessPrice([unlabeled, comparable(45)], "EUR");
    expect(result.comparableCount).toBe(1);
    expect(result.suggestedPrice).toBeNull();
  });

  it("does not combine comparison prices from different currencies", () => {
    const result = assessPrice(
      [comparable(20), { ...comparable(50), currency: "GBP" }],
      "EUR",
    );
    expect(result.comparableCount).toBe(1);
    expect(result.suggestedPrice).toBeNull();
  });
});

describe("listing helpers", () => {
  it("uses only details supplied for the item and makes missing attributes actionable", () => {
    const item = { ...createEmptyItem("ring"), title: "Gold-tone ring", material: "Unknown", size: "7" };
    expect(createListingDraft(item)).toContain("Material: Unknown.");
    expect(createListingDraft(item)).toContain("Size: 7.");
    expect(createListingDraft(item)).not.toContain("authentic");
    expect(getImprovementIdeas(item).some((idea) => idea.includes("condition"))).toBe(true);
  });
});
