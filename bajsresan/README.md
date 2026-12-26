# Bajsresan

3D-spel i webbläsaren för barn, ungefär tre minuter långt. Barnet spelar Bosse Bajs, från toan till reningsverket, och lär sig att bara **kiss, bajs och toapapper** får spolas.

1. **Toan** – tryck på Spola.
2. **Rören** – dra för att styra, fånga toapapper, surfa på det och hoppa när det löser upp sig.
3. **Proppen** – våtservetten sitter fast, och sedan sitter alla fast.
4. **Bytet** – vad får spolas? Därefter drar Rut loss proppen.
5. **Reningsverket** – galler, sand, bakterier som får luft, rent vatten ut.
6. **Biogasen** – värmer ett hus och driver en buss. Bosse åker med på taket och hjälper bussen att köra.
7. **Kommer du ihåg?** – barnet väljer själv ut de tre som får spolas, bland sex saker.

En karta högst upp visar de sex delarna, uppgiften står kvar längst ner och en hand visar rörelsen. Händer inget på en stund upprepas uppmaningen med röst. Man kan inte förlora. Fel val förklaras, och saken kommer tillbaka en gång till. Alla repliker har både röst och text.

## Starta

Lägg mappen på valfri webbserver, till exempel `python3 -m http.server` här, och öppna sidan. Inget byggsteg. Rösterna laddas inte om filen öppnas direkt från disken.

Hoppa till en del med `#roren`, `#proppen`, `#bytet`, `#reningsverket`, `#minns` eller `#slutet`.

## Anpassa för en kund

Ändra `KUND` högst upp i `js/ljud.js`: namn och färg. De syns på startsidan, skåpbilen, skyltarna och Ruts hjälm.

## Filer

- `js/ljud.js` – kundinställningar, repliker, ljud och musik
- `js/motor.js` – rendering, vatten, partiklar, kamera
- `js/figurer.js` – Bosse, Rut, sakerna, bussen
- `js/varld.js` – platserna
- `js/spel.js` – scenerna, styrningen
- `v/` – röster (AI-röster från ElevenLabs)
- `typsnitt/` – Titan One och Baloo 2 (SIL OFL), `lib/` – three.js r160 (MIT)

Allt ligger i mappen, så spelet hämtar inget från andra servrar. Det enda som sparas är om ljudet är på, i spelarens egen webbläsare.

## Fakta

Bygger på [Svenskt Vatten](https://www.svensktvatten.se/om-oss/nyheter-och-press/nyheter/avloppet-ar-ingen-papperskorg/) och MSVA:s skolsidor om [rening](https://msva.se/skola/sa-renas-avloppsvattnet) och [biogas](https://msva.se/skola/fran-bajs-till-biogas). De har inte granskat eller godkänt spelet. Den kemiska reningen av fosfor nämns bara på sidan För vuxna. Målen från Lpfö 18 är citerade från Skolverkets sida. I Sundsvall blir biogasen värme, därför säger Rut att den *kan* driva bussar.
