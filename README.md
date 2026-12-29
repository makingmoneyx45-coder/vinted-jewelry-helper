# Glimmer — jewelry listing studio

A small, local-first web app for organizing rings and chains and preparing their listings. Inventory, comparable notes, and original photos are stored in this browser using IndexedDB.

## Run locally

Requirements: Node.js 22.12 or newer and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for focused pricing/listing-helper tests and `npm run build` for TypeScript and production-build validation.

## What this MVP does

- Keeps ring and chain item details, original photo, listing draft, comparable notes, asking price, and draft/listed/sold status on this device.
- Creates editable listing text from details you entered; it does not add unverified material, condition, size, or authenticity claims.
- Calculates a suggested price as the median of at least two positive manually entered comparable prices, with the observed low/high range shown. One comparison is shown as a reference but is not enough for a suggestion.
- Offers practical prompts to fill in missing listing details.

## Scope and limitations

- This app does not connect to Vinted, post listings, access accounts, scrape listings, or fetch live market data.
- AI image generation and market research are not configured. The app does not generate sample images or pretend to know current prices. The original photo remains the source of truth.
- Browser-local data is not synchronized or backed up. Clearing browser data or changing browsers/devices may remove it; browser storage quotas apply.
- Comparable data is user-entered evidence, not a complete market sample. Check that prices are for genuinely similar pieces and account for differences yourself.

## Safe provider next steps

`src/providers.ts` defines small provider contracts for future image-presentation and market-research integrations. To configure one later, select a provider, document its data handling and costs, and implement it behind the corresponding interface; do not put API keys in client-side source. A production integration that needs secrets should use a trusted server-side component, with explicit user consent before uploading photos or item data.

Any image workflow must preserve the jewelry itself and only change its presentation/background/context. Keep the original photo, label generated variants clearly for human review, and do not infer product attributes. Market results should retain their source and observation date so price suggestions remain explainable.
