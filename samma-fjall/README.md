# Wilda – Samma fjäll

Samma svenska fjäll, samma dag, tre liv: lämmel, fjällräv och kungsörn. Ett projekt av Danne.

**Nu: steg 4.** Dagen hänger ihop: från menyn bär det av över fjället ner i gräset till lämmeln, och när djuret är hemma får man välja: spela vidare, eller följa örnen till ett nytt djur, utan att sidan laddas om. Till sist flyger man tillbaka över platserna man har levt på. I startmenyn väljer man vilket djur man börjar som (`#rav`, `#orn` och `#lammel` i adressen väljer åt en). Lämmeln springer på sina stigar i gräset, äter mossa, skriker åt räven, bär hem gräs och springer till hålet när örnens skugga kommer.

**Steg 2.** Rävens spel börjar nere i lyan. Kryp ut, lyssna, smyg, hoppa och ta maten hem till valparna. Kryp ner igen när du vill och vila i boet.

**Steg 1.** Örnen flyger hem till boet, upp på Helags, jagar ripa på heden och berättar vid boet vad som hotar den. Allt den säger syns som text i samma takt.

## Kör

```
npm install
npm run dev
```

Tryck på Spela för att börja (då får mobilen också spela ljud). Dra sedan med en tumme var som helst, eller använd piltangenter eller WASD. Uppåt stiger, nedåt dyker. Dyk nära marken för att landa. På marken går örnen dit man drar, och ett kort tryck (eller mellanslag) lyfter. Guldfröna visar vägen hela tiden: till boet, upp på Helags, ner till riporna och hem igen.

## Så hänger det ihop

- `data/` rå höjddata och satellitbilder, med [källor och licenser](data/KALLOR.md)
- `tools/hamta_data.py` hämtar datan på nytt, `tools/baka.py` gör om den till spelets filer (behöver Python med numpy, scipy, pillow och rasterio)
- `src/glsl.ts` ljus, dis och färgkurva som alla material delar
- `src/terrain.ts`, `sky.ts`, `flora.ts` fjället
- `src/eagle.ts` örnens form och vingar, `src/flight.ts` hur den flyger
- `src/props.ts` klippan, boet, äggen, ungarna, lämlarna och riporna
- `src/voice.ts` örnens röst och näbbens rörelse. Texterna står där, ljudfilerna i `public/rost/` (en syntetisk röst från ElevenLabs)
- `src/text.ts` texten på skärmen, som lyser upp ord för ord med rösten (typsnitt: Nunito, SIL OFL)
- `src/jakt.ts` ripjakten, `src/tankar.ts` bilderna som ritas i skyn när örnen berättar om hoten
- `src/main.ts` start, `src/varld.ts` det gemensamma fjället, `src/resa.ts` menyn, resorna mellan djuren och slutet
- `src/ornspel.ts` kungsörnens spel
- `src/ravspel.ts` fjällrävens spel, `src/rav.ts` rävens form, päls och rörelser (även valparna och rödräven)
- `src/lammelspel.ts` lämmelns spel, `src/lammel.ts` lämmelns form, päls och rörelser, `src/ang.ts` gräsängen med stigar och hål, `src/bohal.ts` boet under stenen
- `src/lya.ts` kullen med öppningarna, `src/hem.ts` hemmet under marken, `src/sno.ts` spåren, lämmeln under snön och snön som yr
- `src/meny.ts` startmenyn, pausen (Esc eller P på dator) och ljud av/på. Bilderna på korten är tagna ur spelet
- `src/start.ts` laddningsbilden, som väntar på första trycket. Linjen är Helags kam ur höjddatan, och örnen flyger så långt som datan har kommit
- `src/quality.ts` sänker och höjer kvaliteten efter uppmätt bildtid
- [`FAKTA.md`](FAKTA.md) kontrollerade djurfakta

Lägg till `?prov` i adressen för granskningsläge (stillbilder styrda från konsolen), eller `?prov&spela` för att köra spelet med samma verktyg. `?prov&hela` ger hela dagen, med `resa` i konsolen.

## Kartan och naturboken

- **Kartan** (`src/karta.ts`) är första sidan. Fjället går att besöka, resten ligger i dis tills det är byggt. Adresser med `#lammel`, `#rav` eller `#orn` går direkt till fjället.
- **Naturboken** (`src/bok.ts`) fylls när en replik har hörts till större delen. Den visas aldrig mitt i spelet. Allt sparas bara på den egna enheten (`localStorage`, nyckel `wilda-bok`) och töms under Om Wilda.
- Prova kartan i testläge: `?prov&hela&karta`.


## Provbiten: Ekorren

`ekorre.html` är ett fristående prov, inte länkat från spelet: en glänta, en ekorre, springa, klättra, hoppa, samla och bygga ett bo. Koden ligger i `src/skog/`.

- `skog.ts` träden, grenarna som gungar, marken och solens skuggkarta. Varje gren pekar mot ett annat träd
- `spel.ts` styrningen, hoppet som siktar själv och kameran. `ekorre.ts` form, päls och rörelser
- `bo.ts` boet i granen, de sex sakerna och vad man bär. `vag()` i `spel.ts` räknar ut vilka grenar som leder dit man är på väg
- Bygg för sig: `npx vite build -c vite.ekorre.config.ts --outDir <mapp>`. Det vanliga bygget tar inte med provbiten
- Granska: `ekorre.html?prov` ger `window.prov` i konsolen
