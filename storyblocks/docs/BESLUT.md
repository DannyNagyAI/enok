# Beslutslogg

Varför Storyblocks ser ut som det gör. Varje beslut har ett skäl, något vi valde bort och ett pris vi betalar för det.

---

## 1. NPF först – men för hela klassen
**Beslut:** Varje designval prövas mot eleven som behöver mest stöd. Appen säljs inte som "appen för de som har svårt", utan används av hela klassen.

**Varför:** Det som hjälper en elev med NPF – en sak i taget, tydliga steg, uppläsning, lugn – hjälper alla. Ett verktyg som bara vissa elever använder blir utpekande.

**Valde bort:** En separat "specialversion".

**Pris:** Funktioner som många appar har (tävlingar, poäng, snabba belöningar) finns inte.

---

## 2. Ingen tidspress, inga poäng, inga topplistor, inga streaks
**Beslut:** Ingenting i appen mäter barnet mot klockan eller mot andra.

**Varför:** Tidspress och jämförelse är tvärtom mot vad många NPF-elever behöver för att våga skriva. Streaks skapar skuld, inte skrivglädje.

**Valde bort:** Tidsbegränsade utmaningar och klasstopplistor – den modell som flera skrivplattformar bygger på.

**Pris:** Vi har inget enkelt sätt att skapa "vill komma tillbaka"-känsla. Den måste komma från att det är roligt i sig (Ordmagi, egna böcker).

---

## 3. Ingen generativ AI som hittar på
**Beslut:** Alla facit, meningar och förklaringar är handskriven, granskningsbar data. Ordmagi är en liten ordlista och regler – samma mening ger alltid samma bild.

**Varför:** Barn i F–3 ska få rätt svar varje gång. Lärare och skolor måste kunna granska vad appen säger. Förutsägbarhet är också en NPF-princip.

**Valde bort:** AI-genererade bilder, berättelser och rättning.

**Pris:** Innehållet växer bara så fort vi skriver det. Ordmagi kan bara visa de ord som finns i ordlistan.

---

## 4. Fel är aldrig rött
**Beslut:** Appen visar vad som redan stämmer (gröna bockar) och förklarar vänligt vad som är nästan rätt. Ledtrådar kommer i tre steg: en fråga, sedan lyser rätt ord, sist läggs det in.

**Varför:** Ett rött kryss säger "du misslyckades" men inte vad man ska göra. Stegvisa ledtrådar låter barnet lyckas själv så långt det går.

**Valde bort:** Rätt/fel-markering, minuspoäng.

**Pris:** Mer arbete per övning: varje feltyp behöver en egen förklaring.

---

## 5. Ord som block, och fyra stödnivåer
**Beslut:** Barnet börjar med färdiga ordblock (Pussel) och kan gå via Fyll i och Stödord till att skriva helt själv. Nivån kan bytas mitt i en övning, och det barnet redan gjort följer med.

**Varför:** Skrivandet delas upp i bitar som går att greppa – bokstavligen. Att slå ihop meningar och bygga meningar med stöd är beprövade metoder i skrivundervisning.

**Valde bort:** Fri text från start, eller fasta nivåer som läraren låser.

**Pris:** Varje övning måste fungera på fyra sätt, vilket `npm run check` kontrollerar automatiskt.

---

## 6. Ordmagi: språkoberoende motor
**Beslut:** En bild är ett tillstånd av id:n (`subject: 'dragon', verb: 'flyger' …`). Orden är ett lager ovanpå. Svenska, norska och engelska delar samma motor och samma bilder.

**Varför:** Det bevisar att det är grammatiken som styr bilden, inte en svensk specialare. Nya språk kräver bara en ordlista och några grammatikregler (den/det, artiklar).

**Valde bort:** Att hårdkoda svenska strängar i spelet.

**Pris:** Varje språk behöver granskas av någon som har det som modersmål. Grammatiken testas med fasta exempel i `scripts/check-data.ts`.

---

## 7. Minsta möjliga data – och lokalt först
**Beslut:** Utan konto stannar allt i webbläsaren. Med konto har elever bara smeknamn och figur, loggar in med klasskod och bildkod, och läraren kan exportera och radera allt.

**Varför:** Barndata är känsligt. Ju mindre vi sparar, desto mindre kan läcka, och desto enklare blir skolans dataskyddsbedömning.

**Valde bort:** E-post för elever, analysverktyg från tredje part, reklam.

**Pris:** Vi vet mindre om hur appen används. Lärloggen (nedan) är vårt sätt att mäta ändå.

---

## 8. Lärloggen mäts på enheten, utan namn
**Beslut:** Varje färdig mening eller Ordmagi-uppgift sparar en rad: antal ord, stödnivå, ledtrådar, försök. Läraren ser trenden vecka för vecka. Exporten för forskning innehåller bara siffror och en slumpad kod – inga namn, inga meningar.

**Varför:** Vi måste kunna visa att skrivandet växer. Det ska gå utan att samla in personuppgifter.

**Valde bort:** Central insamling av elevtexter.

**Pris:** Data från olika enheter slås inte ihop automatiskt. För en pilotklass räcker det; för större studier behövs en lösning som går via skolans konto.

---

## 9. Gratis och öppen källkod
**Beslut:** Storyblocks är gratis för alla. Koden är AGPL-3.0, innehållet CC BY-SA 4.0.

**Varför:** Alla barn ska få hjälp att skriva, oavsett skola. Öppen kod gör att skolor kan granska hur data hanteras, och AGPL gör att ingen kan stänga in koden och sälja den.

**Valde bort:** Licensförsäljning till skolor.

**Pris:** Ingen intäkt. Drift och utveckling behöver finansieras på annat sätt, till exempel med fondmedel.

---

## 10. Egen SVG-konst och syntetiserade ljud
**Beslut:** Alla bilder är egna SVG-komponenter och alla ljud skapas med WebAudio. Typsnitten ligger lokalt.

**Varför:** Appen fungerar offline, laddar snabbt på skolans Chromebooks och har inga licensproblem. Figurerna kan animeras och färgas om i kod – det som gör Ordmagi möjligt.

**Valde bort:** Bildbanker, ljudfiler, externa typsnitt.

**Pris:** Varje ny figur måste ritas för hand.

---

## 11. Tester som en del av designen
**Beslut:** NPF-löften testas automatiskt: ingen sidledsscroll, övningen får plats på skärmen, uppläsningen säger aldrig samma sak två gånger, axe-granskning (WCAG 2.1 AA) av alla huvudskärmar.

**Varför:** Ett löfte som inte testas bryts vid nästa ändring.

**Pris:** Långsammare att ändra snabbt. Värt det.
