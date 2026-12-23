# Wilda – Samma fjäll

Samma svenska fjäll, samma dag, tre liv: lämmel, fjällräv och kungsörn. Ett projekt av Danne.

**Nu: steg 1b.** Fjället och örnen, som flyger fritt, landar, går och berättar vid sitt bo.

## Kör

```
npm install
npm run dev
```

Dra med en tumme var som helst, eller använd piltangenter eller WASD. Uppåt stiger, nedåt dyker. Dyk nära marken för att landa. På marken går örnen dit man drar, och ett kort tryck (eller mellanslag) lyfter. Guldfröna i början visar vägen till boet.

## Så hänger det ihop

- `data/` rå höjddata och satellitbilder, med [källor och licenser](data/KALLOR.md)
- `tools/hamta_data.py` hämtar datan på nytt, `tools/baka.py` gör om den till spelets filer (behöver Python med numpy, scipy, pillow och rasterio)
- `src/glsl.ts` ljus, dis och färgkurva som alla material delar
- `src/terrain.ts`, `sky.ts`, `flora.ts` fjället
- `src/eagle.ts` örnens form och vingar, `src/flight.ts` hur den flyger
- `src/props.ts` klippan, boet, äggen, ungarna, lämlarna och riporna
- `src/voice.ts` örnens röst och näbbens rörelse. Texterna står där, ljudfilerna i `public/rost/` (en syntetisk röst från ElevenLabs)
- `src/start.ts` laddningsbilden. Linjen är Helags kam ur höjddatan, och örnen flyger så långt som datan har kommit
- `src/quality.ts` sänker och höjer kvaliteten efter uppmätt bildtid
- [`FAKTA.md`](FAKTA.md) kontrollerade djurfakta

Lägg till `?prov` i adressen för granskningsläge (stillbilder styrda från konsolen), eller `?prov&spela` för att köra spelet med samma verktyg.
