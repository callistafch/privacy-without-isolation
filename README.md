# Privacy Without Isolation

An exhibition website built with React, TypeScript, Vite, Tailwind CSS v4, and shadcn/ui.

## Development

Run npm install and npm run dev. Run npm run build for dataset validation, TypeScript checking, and the production build.

## Approach 1: independent dataset playback

The page loads public/datasets/approach1/index.json and its saved perspective and site-top images. Every row comes from an actual calculation of APPROACH 1.gh, using geometry from SITE.3dm. Browsing the website does not run Rhino, call localhost, or require the author's computer.

The four sliders select sampled values. If a requested combination is absent, the closest valid saved combination with the requested slider value is selected, and any other adjusted controls are identified. Both images are preloaded before the displayed iteration changes; all three area values come from that same row. Viewed iterations persist in the visitor's browser and can be exported as CSV.

Dataset source: https://github.com/callistafch/privacy-without-isolation/tree/main/public/datasets/approach1

## Dataset

- schemaVersion: 1
- parameters: samplePosition, platformHeight, platformRadius, wallHeight
- areas: playground, restricted, safe (square meters)
- images: pavilion and site (JPEG)
- calculatedAt: Unix timestamp from the real solve
- source: APPROACH 1.gh

Three values per axis are sampled, including defaults and endpoints. Combinations with missing or invalid area outputs are excluded and recorded in the export diagnostics. No interpolation or invented area values are used.

The local rhino-bridge directory is an authoring/export aid only; it is not required by the deployed site. Original .3dm and .gh files are not included.

## Deployment

Vercel: https://privacy-without-isolation-study.vercel.app

Vite framework, output directory dist. The website and dataset can be deployed together from this repository.
