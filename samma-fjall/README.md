# Samma fjäll

Samma svenska fjäll, samma dag, tre liv: lämmel, fjällräv och kungsörn. Ett projekt av Danne.

**Nu: steg 1.** Fjället och örnen som flyger fritt.

## Kör

```
npm install
npm run dev
```

Dra med en tumme var som helst, eller använd piltangenter eller WASD. Uppåt stiger, nedåt dyker.

## Så hänger det ihop

- `data/` rå höjddata och satellitbilder, med [källor och licenser](data/KALLOR.md)
- `tools/hamta_data.py` hämtar datan på nytt, `tools/baka.py` gör om den till spelets filer (behöver Python med numpy, scipy, pillow och rasterio)
- `src/glsl.ts` ljus, dis och färgkurva som alla material delar
- `src/terrain.ts`, `sky.ts`, `flora.ts` fjället
- `src/eagle.ts` örnens form och vingar, `src/flight.ts` hur den flyger
- `src/quality.ts` sänker och höjer kvaliteten efter uppmätt bildtid
- [`FAKTA.md`](FAKTA.md) kontrollerade djurfakta

Lägg till `?prov` i adressen för granskningsläge (stillbilder styrda från konsolen), eller `?prov&spela` för att köra spelet med samma verktyg.
