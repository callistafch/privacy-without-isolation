# Privacy Without Isolation

React, TypeScript, Vite, Tailwind CSS, and shadcn/ui exhibition website.

## Approach 1

The sliders request Sample Position 0–50 (step 1), Platform Height 1.0–3.0 m (step 0.2), Platform Radius 1.0–3.0 m (step 0.2), and Wall Height 0.6–1.2 m (step 0.1).

The revised dataset was recomputed from APPROACH 1.gh in Rhino. It contains 70 successful sample sets from 77 attempted one-parameter sweeps around the defaults. Seven sets produced missing calculation outputs and are excluded. This is not the full Cartesian product of 43,197 combinations.

Unsaved requested combinations select the nearest valid saved option using normalized parameter distance. The original requested slider values stay visible. The exact saved parameters used for the pavilion, site image, and area values are listed separately. No area values are interpolated.

The upper-left preview loads actual exported pavilion geometry, with drag rotation, zoom, and a reset-view button. Each valid row includes a compressed GLB model, two saved viewport images, and three area results. Model assets load from the GitHub dataset through a pinned asset route. Visitors do not need Rhino, Grasshopper, or a local service.

## Development and validation

Run npm install and npm run dev. Run npm run validate:dataset to validate all local data and geometry files. Run npm run build for metadata validation, TypeScript checking, and the production build. The deployment fetches immutable dataset assets from GitHub, so only metadata must be present in the frontend build package.

Original .3dm and .gh authoring files are not included. The rhino-bridge directory is an authoring/export aid only. It is not used by the deployed website.

## Links

Website: https://privacy-without-isolation-study.vercel.app
Repository: https://github.com/callistafch/privacy-without-isolation
