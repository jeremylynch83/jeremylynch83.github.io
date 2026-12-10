# Maintaining the NeuroTool device directory

This site publishes plain HTML through GitHub Pages. Device pages, the directory, the methods page and the sitemap are committed so the existing deployment needs no build changes.

- Keep specifications in `deviceList.js`, the same source used by the sizer. Do not edit generated HTML, the sitemap, `js/device-fit.js` or `data/device-details/*.json` directly. The generator keeps sizing and compatibility fields in the initial fit catalogue and puts supplementary device information in on-demand detail groups.
- To publish a device, add it to `scripts/device-pages.json` using the exact, trimmed sizer record name and a stable URL slug. Every displayed field needs a matching manufacturer specification for the variant covered. The `verified` values record what was reviewed. The generator displays values from the database and stops if they change. Leave out fields that cannot be confirmed. Specify the manufacturer's length and diameter labels where needed.
- Run `python3 scripts/build-device-pages.py` and commit the generated changes. Run `python3 scripts/build-device-pages.py --check` to detect missing or stale output. The generator requires Python 3.9 or later.
- Serve the repo at the root of a local server with `python3 -m http.server 8000` and check the device page and its sizer link. For any published slug change, preserve the old URL with a redirect.
- After deployment, submit `https://www.neurotool.org/sitemap.xml` in Google Search Console. Inspect the homepage and a sample of device pages, then review impressions and clicks for device queries after six to eight weeks.

## Device sizer checks

Run `node --test scripts/test-neurotool.cjs` with Node 18 or later to check length parsing, verdict priority, model-name matching, named exclusions and aneurysm score input checks. Before deployment, also open a deep link from the device directory and check the Help dialog, unit converter, calculator a side-by-side sizing example, a blank and completed aneurysm form, and removal of a nested device and the outer device.

The sizer and calculator use Vue 2.6.12 and BootstrapVue 2.21.2. Only the sizer uses the selective BootstrapVue bundle. Its component list is in `scripts/bootstrap-vue-sizer/entry.mjs`. After changing the list, run `npm ci` and `npm run build` in that directory, then commit the rebuilt `js/bootstrap-vue-sizer.min.js`. Run `npm run check` to verify the committed bundle. The static site does not need npm to run or deploy. The calculator still loads the full BootstrapVue distribution. The sizer uses only D3 Hierarchy 3.1.2 for circle packing. Versioned licences are in `licenses/`.
