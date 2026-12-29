import type { JewelryItem } from "./model";

export function createListingDraft(item: JewelryItem): string {
  const details = [
    item.material && `Material: ${item.material}.`,
    item.size && `Size: ${item.size}.`,
    item.color && `Color: ${item.color}.`,
    item.condition && `Condition: ${item.condition}.`,
    item.notes,
  ].filter(Boolean);

  const heading = item.title.trim() || `${item.type === "ring" ? "Ring" : "Chain"} for sale`;
  return [heading, ...details].join("\n\n");
}

export function getImprovementIdeas(item: JewelryItem): string[] {
  const ideas: string[] = [];
  if (!item.originalPhoto) ideas.push("Add a clear photo of the actual piece in natural light.");
  if (!item.material.trim()) ideas.push("Add the material only if you can verify it.");
  if (!item.size.trim()) ideas.push(item.type === "ring" ? "Add the ring size if known." : "Add the chain length if known.");
  if (!item.condition.trim()) ideas.push("Describe visible wear or condition in your own words.");
  if (!item.notes.trim()) ideas.push("Add useful details such as weight or clasp type only if known.");
  return ideas;
}
