# Local Rhino / Grasshopper bridge

This bridge runs APPROACH 1.gh in the open Rhino 7 process. It does not replace the definition with approximate formulas. The original .3dm and .gh files are never saved by the bridge.

1. Open SITE.3dm in Rhino and APPROACH 1.gh in Grasshopper. Keep Perspective and Top viewports available. Frame the site in the Top viewport as you want it to appear on the page.
2. In Rhino, run _-RunPythonScript and select start_rhino.py from this directory. It starts the HTTP service inside Rhino and listens only on 127.0.0.1:8765.
3. Keep Rhino open; a separate Python server is not required.
4. Open https://privacy-without-isolation-study.vercel.app/#approach-1 and click Connect to Rhino. If the browser asks for permission to reach local applications, allow it for this website.
5. Each completed solve captures the actual pavilion perspective and site Top viewport and reads the three Number parameters by their exact instance GUIDs. Results are stored in the browser and can be exported as CSV.

The public Vercel page can use this solver only in a browser on the same computer. Visitors elsewhere need their own bridge or a hosted Rhino service. No internet tunnel or firewall opening is configured.

## Parameter mapping

- Sample Position: 71b74aa0-9a67-43c1-bcc7-6f17ee345f5a, integer 0–50.
- Platform Height: 79bf0856-fd30-4032-b85d-518e60445338, raw slider 5–15, expression x*0.2; web value 1–3 m, step 0.2.
- Platform Radius: 4c81db1c-e519-4784-88f9-64a595bbe4cd, same raw/expression mapping.
- Wall Height: b59ebab5-656a-43a6-8273-d6293fbf97c9, 0.6–1.6 m, step 0.1.

## Result mapping

- Playground: 4a47b8bc-fcf7-4934-9d0d-adbf7d8daf3c.
- Restricted: 6b130eb9-1757-46fb-b9fa-b1abd63b9f2d.
- Safe: 9f87b15a-db03-433a-87de-2dd7f06a1942.

Values are read from VolatileData after solving. Errors and missing outputs stop the iteration, leaving previous successful results labeled as previous. No values from the supplied screenshots are used.

## Stop / restart

Stop the embedded HTTP service and Rhino timer using a Rhino Python script with:

    import scriptcontext as sc
    sc.sticky["privacy_website_bridge"].Stop()
    sc.sticky["privacy_website_http"].shutdown()
    sc.sticky["privacy_website_http"].server_close()
    del sc.sticky["privacy_website_http"]

Running start_rhino.py again replaces the previous timer. Runtime queue files stay in this directory's ignored runtime folder. Completed iteration results persist in browser localStorage, up to 100 rows. Camera framing follows the sampled pavilion point; the Top view uses the authored Rhino camera. Solves change slider values in memory; save the source definition yourself only if you want those changes.

## Verification status

Verified: HTTP health, origin restrictions, parameter validation, live Grasshopper output reads, viewport capture, and changed-parameter solves. Height 2.0 m produced playground 1422.6140314948439, restricted 333.1670338616134, safe 233.81790761490234 m². Height 2.2 m produced playground 1334.61948247796, restricted 289.4724174784385, safe 250.47848674120632 m². The public React production build passed. The in-app browser timed out connecting to loopback; complete browser-to-Rhino verification in Edge/Chrome on the Rhino computer.
