# Storyblocks – Play with words. Build worlds.

En spelbaserad webbapp för språk- och skrivträning för barn 6–10 år (F–3), designad NPF-first.
Kärnan är **Sentence Builder**: barnet ser en illustration och pusslar ihop en mening med stora, magnetiska ordblock. När meningen är rätt vaknar bilden till liv.

## Kom igång

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # statisk build i dist/ (fungerar från valfri sökväg)
npm run check    # kontrollerar att alla facit går att lösa med sina block
```

## Vad som finns

| Del | Innehåll |
|---|---|
| **Bygg meningar** | 38 övningar i 9 typer: bygg en mening (inkl. omvänd ordföljd – *Plötsligt hoppar grodan.*), slå ihop meningar, ordet som saknas, gör meningen längre, tokiga meningar, stor bokstav & tecken, min egen mening (välj ord – bilden byggs live), beskriv bilden, skriv själv |
| **Fyra stödnivåer** | 🧩 Pussel · ✏️ Fyll i · 💡 Stödord + meningsstart · 🚀 Själv. Kan bytas mitt i en övning – det barnet redan lagt/skrivit följer med |
| **Lek med ord** | 20 övningar: pussla ordet, bokstaven som saknas, ord och bild, sammansatta ord, lyssna och bygg, stavning, rim. Vokaler och konsonanter har egna färger |
| **Skapa en saga** | 6 teman (3 markerade som äventyr), 3 eller 6 scener, en scen i taget. Bakgrunder, stickers som kan dras, flyttas, roteras, förstoras, vändas. Placerade stickers blir ordblock ("Från bilden"). Början/mitten/slut-guide |
| **Min egen bok** | Bokanimation, titel, författare (valfritt), omslagsdesign, bläddringsbar läsare med uppläsning, redigera senare, lokal bokhylla |
| **Utskrift / PDF** | Illustrerad minibok (2 A5-sidor per A4) och klistra in-ark (A4 med bilder + meningar) |
| **Författarhemligheter** | 7 kort med kort berättelse, illustration, uppläsning och utmaning |
| **För lärare** | Diskret (håll inne 2 s). Välj övningstyper, stödnivå, 3/6 uppgifter → visas som "Dagens uppdrag". Preliminär Lgr22-koppling. Radera lokal data |

### Sentence Builder – interaktioner
- Drag and drop (dnd-kit) med magnetisk snäpp – släpp *nära* en plats så hoppar blocket in.
- Klicka för att placera, klicka igen för att skicka tillbaka. Dra mellan platser för att byta plats.
- Tangentbord: Tab + Enter placerar/tar bort, Mellanslag + piltangenter drar.
- Automatisk stor bokstav i början (utom i övningen där det är själva uppgiften).
- Ordklassfärger: blå = vem/vad, orange = gör, lila = hur, grön = småord.
- **Lyssna först:** när raden är full läser Saga upp meningen och frågar *Låter den rätt?* – barnet väljer *Ja, kolla!* eller *Jag vill ändra*. (Att läsa upp sin egen text är en beprövad strategi för att bearbeta den.)
- **Ledtrådstrappa:** 1) en vägledande fråga och platsen lyser, 2) rätt block lyser, 3) blocket läggs in. Ledtråden är inte en svarsknapp.
- **Specifik återkoppling** i stället för bara "Nästan": punkten står inte sist, fel ord börjar meningen, *en/ett* efter ordet, verbet ska komma som ord nummer två (V2-regeln – särskilt viktig för SvA-elever).
- Ångra, Börja om, Läs upp med karaoke-markering.
- Flera korrekta svar accepteras. Fel ger aldrig rött – bara gula block och en vänlig ledtråd.

## NPF-principer i koden
En uppgift i taget · korta instruktioner som läses upp · förutsägbar progression (stegstig, 3 eller 6 uppgifter) · ingen tidspress, inga liv, poäng, topplistor eller streaks · paus och fortsätt · valbar uppläsning, ljud och animationer · **Fokusläge** (neutral bakgrund, ingen rörelse) · respekterar `prefers-reduced-motion` · inga sidopaneler under övningar · mus, touch och tangentbord.

## Teknik
React 19 + TypeScript + Tailwind CSS 4 + Vite · dnd-kit · Motion · jsPDF · Web Speech API (sv-SE) · WebAudio-syntetiserade ljud (inga ljudfiler) · alla illustrationer är egna SVG-komponenter (`src/art`) · lokala typsnitt (Fredoka, Nunito) – fungerar offline efter första laddning.

```
src/
  art/          stickers (50), bakgrunder (14), Scene-renderare med "kom till liv"-animationer
  components/   SentenceBuilder, WordBuilder, WordBlock, ui
  data/         sentences, words, themes, authors – handskrivna, granskningsbara facit
  lib/          speech, sound, storage, session, books, pdf, words (ordklass/tokenisering)
  screens/      Home, Sentence-/WordScreens, StoryStudio, Books, Authors, Teacher, Gallery (#/galleri)
```

## Data & integritet
Ingen inloggning, betalvägg eller insamling av personuppgifter. Allt (inställningar, framsteg, böcker) sparas i `localStorage` på enheten. Ingen generativ AI används – alla facit är strukturerad data som kontrolleras av `npm run check`.

## Att göra före publicering
- **Faktagranska Författarhemligheter** (`src/data/authors.ts`, alla `reviewed: false`). Texterna bygger på välkända uppgifter och innehåller inga citat, men ska granskas av redaktör.
- **Pedagogisk granskning av Lgr22-kopplingen** – den är markerad som preliminär i lärarvyn.
- Uppläsningskvaliteten beror på enhetens svenska röst (Chromebooks har normalt "Google svenska").
