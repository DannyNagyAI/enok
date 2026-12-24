# Källor och licenser

Allt gäller en ruta runt Helags topp, i UTM 33N (EPSG:32633) med mitten i 370400 E, 6979000 N.

| Fil | Innehåll | Källa | Licens |
|---|---|---|---|
| `hojd_arcticdem_10m_dm.tif` | Höjd, 24 x 24 km, 10 m, decimeter över ellipsoiden | [ArcticDEM Mosaics v4.1](https://www.pgc.umn.edu/data/arcticdem/), Polar Geospatial Center | CC BY 4.0 |
| `hojd_copernicus_50m_dm.tif` | Höjd, 88 x 88 km, 50 m, decimeter över havet | [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/), ESA | Fri licens med krav på källtext |
| `sentinel2_host*.tif` | Markfärg och vatten, 7 sept 2022 | [Sentinel-2 L2A](https://registry.opendata.aws/sentinel-2-l2a-cogs/), ESA | Fri och öppen, källtext krävs |
| `sentinel2_sommar.tif`, `sentinel2_snorik.tif` | Snöfläckar, 13 juli 2024 och 12 juli 2025 | Som ovan | Som ovan |

Källtexterna följer med spelet i `public/KALLOR.txt`.

## Vad som är riktigt och vad som är målat

- Bergens form är mätdata utan överdriven höjd. Högsta punkten i spelet är 1 794 m, mot cirka 1 797 m i verkligheten, eftersom höjden är ett medelvärde per ruta.
- Sjöar, snöfläckar och var marken är grön, roströd eller stenig följer satellitbilderna. Själva kulörerna är en egen palett.
- Snön är hämtad från juli medan höstfärgerna är från september. Det är ett konstnärligt val.
- Markfärg och snö utanför den närmaste rutan (16 x 16 km) är uppskattade ur höjd och lutning.
- Solen står i 287 grader, 11,5 grader över horisonten, och är vald för ljusets skull.

Lantmäteriets höjddata är finare men kräver ett konto. De kan ersätta ArcticDEM senare.

## Kartan över Sverige (`public/karta.webp`)

Målad av `tools/baka_karta.py`. Höjder: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen/Tilezen Joerd), med källtext enligt [deras lista](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Kuster, gränser och sjöar: [Natural Earth](https://www.naturalearthdata.com/), public domain. Trädgräns, skog och slätt är ungefärliga och målade för känslans skull. Platserna för skog, hav, äng och natt är tills vidare bara ungefärliga.

## Sonfjället (`data/sonfjallet/`, till björnens provbit)

Samma källor som ovan, en ruta med mitten i 423400 E, 6906000 N (UTM 33N): ArcticDEM Mosaics v4.1 (10 m), Copernicus DEM GLO-30 (50 m) och Sentinel-2 L2A från 4 september 2021. ArcticDEM har några falska spetsar här; de är ersatta med Copernicus-höjder. Var det växer skog (`bjorn-data/skog.webp`) kommer ur satellitbilden, medan trädens exakta platser är slumpade. Solen står i 255 grader, 19 grader över horisonten. Källtexten som följer med bygget ligger i `bjorn-data/KALLOR.txt`.

## Skuleskogens skärgård (`utter-data/oar.webp`)

Copernicus DEM GLO-30, rutorna N63 E018 och N63 E019, från [öppna datakatalogen på AWS](https://registry.opendata.aws/copernicus-dem/). Omräknad av `tools/baka_oar.py` till 400 x 400 punkter med 50 meter mellan (20 x 20 km), med vänsterkanten vid stranden nedanför Slåttdalsberget. Backen, bäcken, skrevan, stenen och lyan är formade för hand.

## Dalen kring Jockfall (`lax-data/dal.webp`)

Copernicus DEM GLO-30, rutan N66 E022, från [öppna datakatalogen på AWS](https://registry.opendata.aws/copernicus-dem/). Omräknad av `tools/baka_dal.py` till 400 x 400 punkter med 50 meter mellan (20 x 20 km), med fallet i mitten. Älven, fallet, trappan och stränderna är formade för hand.
