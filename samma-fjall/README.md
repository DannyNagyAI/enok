# Wilda

Ett 3D-spel där man är djuren. Sju svenska djur på fem platser: lämmel, fjällräv och kungsörn på Helags, ekorren i Ljungdalen, björnen på Sonfjället, uttern i Skuleskogen och laxen i Kalix älv. Ett projekt av Danne.

## Samma fjäll: Helags

Samma fjäll, samma dag, tre liv.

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
- `src/props.ts` klippan, boet, äggen, ungarna och lämlarna på håll (samma form som i `lammel.ts`)
- `src/ripa.ts` ripans form och vingar
- `STUM` i `src/voice.ts` är repliker som väntar på inläsning (`syn`, `l_hor`). Lägg filen i `public/rost/`, sätt tiderna i `LINES` och ta bort nyckeln
- `src/voice.ts` örnens röst och näbbens rörelse. Texterna står där, ljudfilerna i `public/rost/` (en syntetisk röst från ElevenLabs)
- `src/text.ts` texten på skärmen, som lyser upp ord för ord med rösten (typsnitt: Nunito, SIL OFL)
- `src/jakt.ts` ripjakten, `src/tankar.ts` bilderna som ritas i skyn när örnen berättar om hoten
- `src/main.ts` start, `src/varld.ts` det gemensamma fjället, `src/resa.ts` menyn, resorna mellan djuren och slutet
- `src/ornspel.ts` kungsörnens spel
- `src/ravspel.ts` fjällrävens spel, `src/rav.ts` rävens form, päls och rörelser (även valparna och rödräven)
- `src/lammelspel.ts` lämmelns spel, `src/lammel.ts` lämmelns form, päls och rörelser, `src/ang.ts` gräsängen med stigar och hål, `src/bohal.ts` boet under stenen
- `src/lya.ts` kullen med öppningarna, `src/hem.ts` hemmet under marken, `src/sno.ts` spåren, lämmeln under snön och snön som yr
- `src/meny.ts` startmenyn, pausen (Esc eller P på dator) och ljud av/på. Bilderna på korten är tagna ur spelet
- Öppningsbilden: solen går upp över Helags medan spelet hämtas (`index.html`, lagren `gry-*.webp` och `start-*.webp`), sedan flyger örnen in och knappen "Upptäck" kommer (`src/start.ts`). Sista lagret är exakt örnens första bild. Ändras ljuset eller kameran i öppningen: kör `tools/gryning.cjs` och `tools/gryning.py` igen
- `src/logga.svg` loggan, ritad av `tools/logga.py` med uppmätta avstånd mellan bokstäverna. Läggs in i sidan när den byggs
- `src/glas.css` glaset: startsidan, kartan, menyn och rutorna. Platserna med egen sida har samma stil i `src/kartknapp.css`
- `src/quality.ts` sänker och höjer kvaliteten efter uppmätt bildtid
- `src/prat.ts` det som ekorren och björnen säger: orden i takt, munnen, och rösten om filen finns
- [`FAKTA.md`](FAKTA.md) kontrollerade djurfakta

Lägg till `?prov` i adressen för granskningsläge (stillbilder styrda från konsolen), eller `?prov&spela` för att köra spelet med samma verktyg. `?prov&hela` ger hela dagen, med `resa` i konsolen.

## Kartan och naturboken

- **Kartan** (`src/karta.ts`) kommer efter öppningsbilden. Fyra platser går att besöka: Helags (`index.html`), ekorrens skog i Ljungdalen (`ekorre.html`) och björnens Sonfjället (`bjorn.html`). Nålarna pekar på de riktiga platserna, uträknade med kartans projektion i `tools/baka_karta.py`. Resten ligger i dis tills det är byggt. `src/kartknapp.ts` är vägen tillbaka till kartan. Adresser med `#lammel`, `#rav` eller `#orn` går direkt till fjället.
- **Naturboken** (`src/bok.ts`) fylls när en replik har hörts till större delen. Den visas aldrig mitt i spelet. Allt sparas bara på den egna enheten (`localStorage`, nyckel `wilda-bok`) och töms under Om Wilda.
- Prova kartan i testläge: `?prov&hela&karta`, och öppningsbilden: `?prov&hela&start`.


## Formspråket

Som ett naturreportage för barn: stora bilder, platsen och breddgraden, en rubrik, och djuret fritt i bilden. Inget är lånat från någon tidning eller filmstudio.

- Rubriker i Young Serif (`public/rubrik.woff2`, latinska tecken), all annan text i Nunito. Gult `#ffc24a` betyder nytt eller valt. Den ljusa runda knappen är alltid nästa steg
- `src/glas.css` start, karta och menyer. `src/bok.css` naturboken. `src/sida.css` titel, slut, hjälptext och knappar på alla platser med egen sida
- `src/kartknapp.ts`: slutrutan visar de bilder man har hittat, och `rum()` flyttar bilden så att texten inte täcker djuret
- Kartans foto av platsen ligger bakom titeln medan djurets sida hämtas (tillägget `vy` i `vite.config.ts`)
- Kartans linjer och havens namn ligger i `src/karta.ts`, räknade i samma projektion som `tools/baka_karta.py`

## Ekorren i Ljungdalen

`ekorre.html` öppnas från kartan: en glänta, en ekorre, springa, klättra, hoppa, samla, bygga ett bo och klättra upp i toppen med utsikt mot fjället. Koden ligger i `src/skog/`.

- `skog.ts` träden, grenarna som gungar, marken och solens skuggkarta. Varje gren pekar mot ett annat träd
- Två snabba tryck (eller mellanslag två gånger) är hopp ner på marken, `hoppaNer` i `spel.ts`. Knappen `#platsen` visar var boet ska vara. Nära boet, med något i munnen, blir den `Bygg här!` och ekorren tar sig dit själv (`tillBo`)
- Fyndet: ekorren tar bara saker på marken eller en gren, aldrig i luften. Då stannar den, håller upp saken och säger vad den är till (`fynd` i `spel.ts`, replikerna `t_*` i `rost.ts`). Ett nytt drag hoppar över stunden. Skylten `#saken` visar vad som ligger där
- `spel.ts` styrningen, hoppet som siktar själv och kameran. `ekorre.ts` form, päls och rörelser
- `bo.ts` boet i granen, de sex sakerna och vad man bär. `vag()` i `spel.ts` räknar ut vilka grenar som leder dit man är på väg
- `topp.ts` granens topp: skogen runt om, fjället i diset och örnen som flyger förbi. Utsikten ligger i `skog-data/utsikt.webp` och bakas av `python3 tools/baka_utsikt.py` ur höjddatan i `data/`
- `mard.ts` mården: den följer ekorrens spår, faller mjukt när grenen är för tunn och kommer tillbaka efter en stund. Samma skelett som ekorren, med egna mått och färger (`MARD` i `ekorre.ts`)
- `rost.ts` det ekorren säger. Texterna står överst i filen. En fras utan ljudfil visas som text medan munnen rör sig och ekorren smackar
- Ge en fras röst: lägg `e_namn.mp3` i `skog-rost/` och skriv in längden och starttiderna i `rost.ts`. Rösten är ElevenLabs "Filip", upptonad 1,10 gånger. Med röst: e_hej, e_forst, e_snart. Saknas: e_latt, e_nott, e_svans, e_klart, e_upp, e_topp, e_orn, e_slut
- Bygg för sig: `npx vite build -c vite.ekorre.config.ts --outDir <mapp>`. Då syns ingen kartknapp. Det vanliga bygget (`npm run build`) tar med alla tre platserna
- Granska: `ekorre.html?prov` ger `window.prov` i konsolen

## Björnen på Sonfjället (`bjorn.html`)

En höstdag som brunbjörn på det riktiga Sonfjället. Dra för att gå, släpp i bärriset för att äta, tryck för att resa dig och vädra. Tryck vid en björk så kliar björnen ryggen. När björnen pratar och står still går kameran runt och visar den framifrån (inte vid minskad rörelse). Sex hinkar bär, sedan snöar det och björnen kryper in i idet, snurrar ett varv i bädden och somnar.

- `npx vite build -c vite.bjorn.config.ts --outDir <mapp>` bygger den för sig
- `python tools/hamta_data.py sonfjallet` och `python tools/baka.py sonfjallet` gör kartan i `bjorn-data/`
- `src/uppslag.ts` björnens uppslag i naturboken, mallen för nya djur: sex upptäckter, något att prova på riktigt och en del för vuxna med frågor och källor. Samma sida hemma och i skolan. Bilderna tas med `tools/bok_bjorn.cjs`. Lämmeln, fjällräven och örnen har samma mall. `src/spara.ts` är boken på enheten, som alla platser skriver i
- `src/bjorn/yr.ts` dofterna: varje doft är ett stråk med egen färg och rörelse. `spel.ts` avgör vad som luktar (`dofter`) och vilket stråk man väljer genom att gå (`folj`). `riv.ts` är torrtallen där en annan björn har varit
- `src/bjorn/bjorn.ts` form, päls och rörelser, `src/bjorn/skog.ts` gran och fjällbjörk, `src/bjorn/ris.ts` bärris, myrstack och ide, `src/bjorn/spel.ts` spelet, `src/bjorn/yr.ts` doft och snö
- `src/bjorn/ord.ts` det björnen säger. Rösten är inte inläst än, så orden visas med ett brummande till. Lägg ljudfiler med samma namn i `bjorn-rost/`
- `src/bjorn/ide.ts` idet inuti: gången, kammaren, bädden och ljuset. Byggs lite i taget efter första hinken

## Uttern

`utter.html`: en vintermorgon i Skuleskogen. Kana, bromsa genom att dra neråt, gå fritt, hitta det öppna vattnet, doftstenen och lyan, dyk efter fisk och ge syskonet den första. Koden ligger i `src/utter/`.

- `platser.ts` stenen, lyan och platserna att hitta. `ord.ts` det uttern säger (ingen röst inläst än). `utter-data/oar.webp` skärgården, bakad av `tools/baka_oar.py`
- `tools/bok_utter.cjs` tar bilderna till naturboken
- `mark.ts` backen, bäcken, klyftan, havsisen och vaken, allt räknat fram. `trad.ts` granarna
- `spel.ts` kanandet, hoppen, simningen, syskonet och kameran. `utter.ts` form, päls och rörelser
- `under.ts` världen under isen och fiskarna. `sal.ts` gråsälen. `yr.ts` snörök, bubblor och spår
- Hoppen kommer av sig själva när backen faller undan snabbare än uttern. Ett tryck i luften är en volt
- Den som letar länge får hjälp: stimmen söker sig närmare vaken
- Bygg för sig: `npx vite build -c vite.utter.config.ts --outDir <mapp>`
- Granska: `utter.html?prov` ger `window.prov` i konsolen

## Laxen

`lax.html`: en ljus sommarnatt i Kalix älv. Simma mot strömmen, vila bakom stenarna, följ lukten av hemma, hoppa i Jockfall, hitta laxtrappan, bli räknad och lägg äggen i gruset. Koden ligger i `src/lax/`.

- `alv.ts` hela älven i ett mått: `s` meter uppströms, `o` meter åt höger. Botten, block, vattenyta, fallen, trappan och bergen. `ljus.ts` ljuset i luften och under ytan
- `lax.ts` form, fjäll, simrörelse, höstdräkt och ynglet. `skog.ts` granar och björkar. `yr.ts` strömstråk, strålar, stänk, dimma och doft
- `spel.ts` simmandet, hoppen, trappan, gropen, äggen och kameran. `ord.ts` det laxen säger (ingen röst inläst än; filer läggs i `lax-rost/`)
- `lax-data/dal.webp` bergen runt Jockfall, bakade av `tools/baka_dal.py`
- Hoppen: håll och släpp. Varje för kort försök gör nästa lättare, så ingen fastnar
- Bygg för sig: `npx vite build -c vite.lax.config.ts --outDir <mapp>`
- Granska: `lax.html?prov` ger `window.prov` i konsolen
- Bokens bilder, kortet och kartbilden tas med `node tools/bok_lax.cjs <mapp>`
