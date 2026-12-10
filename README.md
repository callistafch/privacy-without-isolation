# Privacy Without Isolation

React, TypeScript, Vite, Tailwind CSS, and shadcn/ui exhibition website.

## Approach 1 dataset

All 750 requested combinations were calculated in Rhino using APPROACH 1.gh. There are 686 complete results and 64 unavailable results, each retried once. The unavailable cases contain 30 Grasshopper geometry errors, 26 missing restricted-area outputs, and 8 missing safe-zone outputs. No area values are invented or interpolated.

The grid uses sample positions 0, 2, 3, 6, 9, 12, 19, 22, 42, 48; platform height and radius 1.0-3.0 m in 0.5 m steps; and wall height 0.8-1.2 m in 0.2 m steps. No other combinations are included.

Every complete result includes an exported rotatable GLB pavilion, a site top view, and three exact area outputs in square meters. The interactive preview combines the pavilion with one shared 3D export of the visible Rhino site: trees, landscape, paths, fences, roads, and adjacent buildings. Sample positions use the actual Grasshopper point coordinates. Site materials use lightweight colors sampled from the source textures. View site frames the park; Reset view returns to the selected pavilion. No perspective screenshots are loaded or stored in the website dataset. The index.json manifest and combinations.csv report account for all 750 combinations. The 686 pavilion models, 686 top views, 686 calculated-area models, and shared surroundings model are validated. The site asset is downloaded once and reused across parameter changes; pavilion geometry and calculated areas are unchanged.

For an unavailable combination, the page clearly labels the nearest valid saved option. The requested slider values remain visible, and the actual parameters used for the displayed model, views, and results are listed separately. Visitors do not need Rhino or a local bridge.

## Development

Run npm install and npm run dev. Run npm run validate:dataset to check local images, geometry, ranges, area outputs, and coverage of all 750 requested combinations. Run npm run build for metadata validation, TypeScript checking, and a production build.

The deployment serves immutable GitHub dataset assets through the pinned Vercel rewrite. The rhino-bridge folder and tools/export-full-grid.py are authoring aids. The exporter checkpoints its progress and resumes without recalculating completed rows. Original .3dm and .gh files are not included or overwritten.

Website: https://privacy-without-isolation-study.vercel.app
Repository: https://github.com/callistafch/privacy-without-isolation

## 3D result areas and viewing modes

With surroundings is the default view and includes the site, selected pavilion, and three colored area layers. Each layer can be toggled independently; the legend shows the original saved area value in square meters. Pavilion only isolates the same selected geometry. The viewing mode and layer selections persist when changing iterations.

All 686 valid iterations include playground, restricted-area, and safe-zone geometry exported from the inputs of the corresponding Grasshopper Area components. The exporter verifies the evaluated parameters and saved area outputs before writing the geometry. Exact curve-area sums must match the saved outputs; display triangulation is checked to within the larger of 0.005 square meters or 0.05 percent. The original numeric results are unchanged. Export audit data is embedded in each area's GLB asset metadata.

The area-only authoring export is rhino-bridge/export_areas.py. It checkpoints each result, reuses unchanged Grasshopper inputs, and takes no screenshots. Browser scene assembly preserves the user's camera when toggling area layers and frames the pavilion when switching viewing modes.
