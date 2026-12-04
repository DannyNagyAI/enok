# Integritetspolicy för Storyblocks

> **UTKAST – inte publicerad.** Fälten inom [hakparentes] måste fyllas i, och texten bör läsas av någon som kan dataskydd i skolan innan den används.

Senast uppdaterad: [DATUM]

Storyblocks är en gratis skrivapp för barn i förskoleklass till årskurs 3. Vi samlar in så lite som möjligt, säljer aldrig data, visar ingen reklam och använder inga analysverktyg från tredje part.

## Vem ansvarar?
- **Kontakt för frågor om personuppgifter:** [NAMN], [E-POST]
- **När en skola använder konton** (klasser och elevinloggning) är skolans huvudman *personuppgiftsansvarig* för elevernas uppgifter, och Storyblocks är *personuppgiftsbiträde*. Vi skriver gärna ett personuppgiftsbiträdesavtal – kontakta oss.
- **För intresseanmälningar från lärare** (formuläret på webbplatsen) är [NAMN] personuppgiftsansvarig.

## 1. Utan konto
Det mesta i Storyblocks fungerar helt utan konto. Då sparas allt – böcker, gjorda övningar, inställningar och lärloggen – **bara i webbläsaren på enheten**. Ingenting skickas till oss. Det försvinner om webbläsarens data rensas, och kan raderas under *För lärare → Radera all lokal data*.

## 2. Med konto (skola och klass)
| Vem | Vad vi sparar | Varför |
|---|---|---|
| Lärare | E-post, visningsnamn, lösenord (bara som krypterad hash) | För att kunna logga in och hantera sina klasser |
| Elev | Smeknamn, vald figur, bildkod (bara som krypterad hash), klass | För att eleven ska kunna logga in utan e-post |
| Elev | Egna böcker (text och bilder) och vilka övningar som är gjorda | För att arbetet ska finnas kvar mellan lektioner och enheter |
| Alla | Inloggningssession (en slumpad kod, bara som hash) | För att hålla användaren inloggad. Lärare 12 timmar, elever 8 timmar |
| Alla | Logg över *vem som gjorde vad* (t.ex. "lärare skapade elev"), aldrig innehållet | Säkerhet och felsökning |

Vi sparar **aldrig** elevers e-post, efternamn, personnummer eller foton.

**Lagringstid:** Uppgifterna finns kvar tills läraren raderar eleven eller klassen, eller läraren raderar sitt konto. Raderingen är omedelbar och tar bort böcker, framsteg och sessioner. [Ange om och när inaktiva konton rensas automatiskt.]

**Export:** Läraren kan exportera all data om en elev som en fil.

## 3. Lärloggen
Lärloggen mäter hur skrivandet växer: antal ord per mening, stödnivå, ledtrådar och försök. Den sparas **bara på enheten** och skickas inte till oss. Läraren kan ladda ner en anonym CSV-fil med bara siffror och en slumpad kod för enheten – inga namn och inga meningar.

## 4. Intresseanmälan från lärare
När en lärare anmäler intresse sparar vi namn, e-post i jobbet, skola, kommun, roll, årskurs och ett valfritt meddelande, samt tidpunkten för samtycket. Vi använder det bara för att kontakta er om testperioden. Uppgifterna raderas när testperioden är slut och delas inte med någon annan. Den lagliga grunden är samtycke, som kan återkallas när som helst via [E-POST].

## 5. Uppläsning
Storyblocks läser upp text med **webbläsarens inbyggda röster**. Vi skickar ingen text till någon rösttjänst. Men vissa webbläsare använder röster som körs på webbläsartillverkarens servrar (till exempel Googles röster i Chrome). Då skickar webbläsaren texten som ska läsas upp – övningstexten eller elevens mening – till tillverkaren. Uppläsningen går att stänga av under inställningar.

## 6. Var finns uppgifterna?
Servern och databasen körs hos [DRIFTLEVERANTÖR] i [LAND/REGION INOM EU]. Ingen data överförs till länder utanför EU/EES av oss.

## 7. Säkerhet
Lösenord, bildkoder och sessioner lagras som hashar. Sessionscookies kan inte läsas av andra webbplatser eller av skript. API:t skyddas mot upprepade inloggningsförsök. Koden är öppen och kan granskas av vem som helst: [LÄNK TILL REPO].

## 8. Dina rättigheter
Du har rätt att få veta vilka uppgifter vi har om dig eller ditt barn, att få dem rättade eller raderade, och att invända mot behandlingen. För elevkonton vänder du dig i första hand till skolan, som kan exportera och radera direkt i appen. Du kan också kontakta oss på [E-POST]. Om du är missnöjd kan du klaga hos Integritetsskyddsmyndigheten (IMY), imy.se.

## 9. Cookies
Storyblocks använder bara en nödvändig cookie för inloggning när man har konto. Inga spårnings- eller reklamcookies. Utan konto används webbläsarens lokala lagring (localStorage) för att spara arbetet på enheten.
