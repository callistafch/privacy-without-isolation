# Privacy Without Isolation

React, TypeScript, Vite, Tailwind CSS, and shadcn/ui exhibition website.

## Approach 1

The selected grid uses sample positions 0, 2, 3, 6, 9, 12, 19, 22, 42, 48; platform height and radius 1.0–3.0 m in 0.5 m steps; and wall height 0.8–1.2 m in 0.2 m steps. This defines 750 combinations. Only data matching this grid is included. The full export is resumable with tools/export-full-grid.py; unavailable Grasshopper outputs are recorded explicitly.

Unsaved requested combinations select the nearest valid saved option using normalized parameter distance. The original requested slider values stay visible. The exact saved parameters used for the pavilion, site image, and area values are listed separately. No area values are interpolated.

The upper-left preview loads actual exported pavilion geometry, with drag rotation, zoom, and a reset-view button. Each valid row includes a compressed GLB model, two saved viewport images, and three area results. Model assets load from the GitHub dataset through a pinned asset route. Visitors do not need Rhino, Grasshopper, or a local service.

## Development and validation

Run npm install and npm run dev. Run npm run validate:dataset to validate all local data and geometry files. Run npm run build for metadata validation, TypeScript checking, and the production build. The deployment fetches immutable dataset assets from GitHub, so only metadata must be present in the frontend build package.

Original .3dm and .gh authoring files are not included. The rhino-bridge directory is an authoring/export aid only. It is not used by the deployed website.

## Links

Website: https://privacy-without-isolation-study.vercel.app
Repository: https://github.com/callistafch/privacy-without-isolation
