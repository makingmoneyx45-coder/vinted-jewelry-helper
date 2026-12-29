export interface ImagePresentationRequest {
  originalPhoto: Blob;
  presentationPrompt: string;
}

export interface ImagePresentationVariant {
  image: Blob;
  label: "AI-generated — review before use";
}

export interface ImagePresentationProvider {
  createPresentationVariant(request: ImagePresentationRequest): Promise<ImagePresentationVariant>;
}

export interface MarketSearchRequest {
  query: string;
  itemType: "ring" | "chain";
}

export interface MarketSearchResult {
  title: string;
  price: number;
  currency: string;
  sourceUrl: string;
  observedAt: string;
}

export interface MarketResearchProvider {
  findComparables(request: MarketSearchRequest): Promise<MarketSearchResult[]>;
}

export const providerSetup = {
  image: {
    configured: false,
    message: "No image provider is configured. Keep and use the original photo; no generated images are shown here.",
  },
  market: {
    configured: false,
    message: "No market provider is configured. Add comparable prices manually; no live listings are fetched.",
  },
} as const;
