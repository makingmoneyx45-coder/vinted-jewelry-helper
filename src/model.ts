export type JewelryType = "ring" | "chain";
export type ListingStatus = "draft" | "listed" | "sold";

export interface ComparableListing {
  id: string;
  title: string;
  price: number;
  currency: string;
  sourceUrl: string;
  observedAt: string;
}

export interface JewelryItem {
  id: string;
  title: string;
  type: JewelryType;
  status: ListingStatus;
  material: string;
  size: string;
  color: string;
  condition: string;
  notes: string;
  askingPrice: number | null;
  currency: string;
  listingText: string;
  originalPhoto: Blob | null;
  comparables: ComparableListing[];
  createdAt: string;
  updatedAt: string;
}

export function createEmptyItem(type: JewelryType = "ring"): JewelryItem {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: "",
    type,
    status: "draft",
    material: "",
    size: "",
    color: "",
    condition: "",
    notes: "",
    askingPrice: null,
    currency: "EUR",
    listingText: "",
    originalPhoto: null,
    comparables: [],
    createdAt: now,
    updatedAt: now,
  };
}
