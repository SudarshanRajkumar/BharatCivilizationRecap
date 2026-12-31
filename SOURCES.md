# Source register and data preparation

Data prepared for the 31 December 2026 atlas edition. Dates in the interface distinguish present geography, 2011 census observations, dated historical sources and fictional scenarios.

## Physical and political geography

- [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) provides public-domain geography. This distribution uses clipped, simplified 1:10m admin-0 and admin-1, rivers and lake centre lines, lakes, roads, railroads, and Natural Earth I and hypsometric terrain rasters. The India outline is a union of the admin-1 geometries. A short correction table classifies the eight union territories independently of inconsistent source type fields. This does not revise the boundaries.
- [Natural Earth disputed boundaries policy](https://www.naturalearthdata.com/about/disputed-boundaries-policy/) explains the de facto convention. These depictions differ from some official maps and national claims. The atlas does not determine sovereignty, represent an official survey, delineate the LAC or adjudicate border disputes. Island outlines and small enclaves are generalized.
- [GeoNames India](https://download.geonames.org/export/dump/IN.zip), © GeoNames contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modifications include filtering, spatial sampling, spelling normalization, administrative codes, ordering and rounded coordinates. GeoNames identifiers are retained for source links. Population fields rank labels only. The sample favours the Northeast and islands. Some alternative names, secondary capitals and seasonal seats may be missing. Labels can move or disappear as the camera changes.
- Terrain Tiles were accessed on 2026-12-31 from [AWS Registry of Open Data](https://registry.opendata.aws/terrain-tiles/). [Mapzen elevation credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Tile heights were transformed into local Terrarium tiles and shaded relief. The map colour ramp is interpretive. White highlands are a rendering convention rather than observed current snow cover. Surrounding terrain fades to Natural Earth beyond the primary region. The local hill tiles cover a smaller extent than the national map.
- The 3D world reads the same local Terrarium tiles at zoom 6. It records elevation, relief and a skyline of 48 bearings in three distance bands with each world. Nearby hill size and the distant ridges follow those values. No display exaggeration is applied to walkable ground. Where a tile is missing, a generated skyline is used and labelled in the menu.
- The original illustration of the Varanasi ghats was generated for the overview card. It is decorative. No generated image supplies cartographic facts.

## Statistics and regional themes

[Government of India Economic Survey 2023–24, statistical appendix, table 8.7](https://indiabudget.gov.in/budget2024-25/economicsurvey/doc/Statistical-Appendix-in-English.pdf#page=185) reproduces the 2011 population in thousands. The map displays totals, not densities. Where geographies changed, each successor polygon uses the combined historical total and the details flag the grouping. Do not sum the rendered polygons. Daman and Diu and Dadra and Nagar Haveli are aggregated. The India overview uses the national 2011 count rounded to 1.21 billion. [Census of India reference](https://censusindia.gov.in/census.website/en/data/population-finder).

See `data/themes.ts` for the cited Agriculture Export Policy, Ministry of Ports report, Indian Minerals Yearbook and UNESCO site records. Pins are illustrative locators. They do not encode farm boundaries, deposit reserves, trade volumes, climate forecasts or quantified economic estimates. Administrative and physical layers can be switched on as modern geographic references when viewing a historical date.

## Historical and cultural material

- [André Ourednik and contributors, Historical Basemaps](https://github.com/aourednik/historical-basemaps), GPL version 3. The independent GeoJSON files in `public/history` are modified regional extracts of the upstream world files, distributed under the same license. [Complete license](public/history/COPYING.txt). Source form is included as editable GeoJSON. Changes on 2026-12-31 include clipping to 59–101° E and 4–39° N, simplification, geometry repair, filtering, rounding and retaining name and subject group. The conversion script is in `scripts/history.py`. The transformations do not establish accuracy. Some world-scale groups use broad cultural, colonial or outdated terms. Labels can omit smaller kingdoms, fluid tributary relationships and contested zones. Edges along the extract rectangle are artifacts. Selected snapshots can differ from the dates in the independent narrative catalogue. The map always reports the source year. The app omits the upstream 1945 geometry because the region labels were inconsistent with the pre-Partition period.
- `data/periods.ts`, `data/heritage.ts` and `data/battles.ts` contain original summaries, qualified locations and record-level external references. They include links to NCERT material, district records, museums, local accounts, academic works and the [UNESCO India inventory](https://whc.unesco.org/en/statesparties/in). The archive is selective and should be reviewed before academic or high-stakes use. External hosts may block automated requests, move documents or require internet access. Links are not mirrored. A citation to a site history does not imply a surveyed marker. Some campaign anchors use modern town centres for orientation.
- Eighteen records were added with the 3D release: Chittor, Pratapgad, Wandiwash, Wadgaon, Pollilur, Lahore, Khadki, Chillianwala and Gujrat, Maiwand, Neuve Chapelle, the Third Anglo-Afghan War, Indian divisions in the Second World War, Rezang La, Nathu La and Cho La, the Simla Agreement, the Assam Accord, the Naga ceasefire and the 2021 Line of Control understanding. Their key facts were checked against search extracts from the cited institutional pages. The build environment could not open those pages directly, so follow each link and review it before relying on an entry. Events fought outside the map use a memorial or city in India as a labelled locator.
- The sole undated Vedic account is separate from timeline playback. No interpolation of troop movements, armies or casualty figures is attempted. Arrow motion is illustrative. Layers for settlements and networks describe modern geography. The fictional model is independent of archival datasets.
- The 3D world contains no imported models, textures or sounds. Block art, item icons, figures and buildings are original and drawn in code. Building shapes and clothing are loosely inspired by regional forms and do not copy a specific structure or a ceremonial textile. Residents' names are fictional uses of common regional names. [Three.js](https://github.com/mrdoob/three.js) is used under the MIT License.
- Fontsource packages provide Cinzel, Lora and Source Sans 3 under the SIL Open Font License. Font license texts are included in `public/licenses`. Third-party packages retain their own licenses.

## Optional rebuild of geographic files

The app ships with prepared files. No GIS software or downloads are necessary for ordinary development. To rebuild the extracts, use a separate working directory with adequate free space. Source feeds evolve. A fresh download may differ from the supplied version.

1. Install GDAL with its MVT and GeoPackage drivers, Python 3 with shapely 2, rasterio, numpy, scipy and requests, and the Node dependencies in the project. The preprocessing scripts use sharp supplied with Next.js.
2. In the working directory, put the [Natural Earth 10m files](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson) named `admin_1_states_provinces.json`, `admin_0_countries.json`, `rivers_lake_centerlines.json`, `lakes.json`, `roads.json` and `railroads.json`. Strip the original ne_10m_ prefix and change the geojson extension to json. Extract IN.txt from the GeoNames country archive.
3. Extract the GeoTIFFs from [Natural Earth I](https://naturalearth.s3.amazonaws.com/10m_raster/NE1_HR_LC_SR_W_DR.zip) and [hypsometric relief](https://naturalearth.s3.amazonaws.com/10m_raster/HYP_HR_SR_OB_DR.zip) alongside the JSON. Place [the historical index](https://raw.githubusercontent.com/aourednik/historical-basemaps/master/index.json) there as index.json.
4. Run the following from the project root after setting DATA to that directory. The elevation and historical scripts download the selected source tiles and years. Confirm that download counts match before proceeding.

```sh
export DATA=/absolute/path/to/source-data
python3 scripts/geography.py "$DATA"
sh scripts/networks.sh
python3 scripts/elevation.py "$DATA"
python3 scripts/grids.py "$DATA"
node scripts/terrain.mjs "$DATA"
node scripts/dem.mjs "$DATA"
node scripts/northeast.mjs "$DATA"
node scripts/overview.mjs
python3 scripts/history.py "$DATA"
npm test
```

Review any changed coordinates, administrative codes, date windows, source licenses and shapes before release. The map bounds and available zoom levels must agree with both renderers.
