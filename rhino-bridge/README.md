# Rhino authoring export

The deployed website uses the saved dataset and does not connect to Rhino. This directory is used only to author and export geometry and calculation results. Original .3dm and .gh files are not saved by these scripts.

Open SITE.3dm and APPROACH 1.gh, then run start_rhino.py using Rhino RunPythonScript to process the local export queue. Each solve reads the four sliders and three area outputs by GUID, exports pavilion geometry, and captures only the site top view. No perspective screenshot is taken.

The requested grid and resumable exporter are in tools/export-full-grid.py. Height and radius use their Grasshopper x*0.2 expressions; floating slider precision preserves the requested 0.5 m steps. Missing outputs and Grasshopper errors remain explicit failures.

export_site.py exports visible static site geometry once for all iterations. It uses the authored site origin and the actual Grasshopper sample point list to align each local pavilion. The generated site-context metadata and texture-color inputs live in the workspace work/site directory. The public manifest stores the shared model URL and coordinate map.

The local HTTP server is an optional authoring aid. Visitors use only the public GitHub/Vercel assets.

Area-only export: run export_areas.py inside Rhino with the same source definition. It exports the actual input geometry of the three Area components for the saved valid rows. It verifies numeric outputs, mesh area tolerance, and parameter precision, and checkpoints in work/areas. A work/areas/stop.flag file stops the timer cleanly.
