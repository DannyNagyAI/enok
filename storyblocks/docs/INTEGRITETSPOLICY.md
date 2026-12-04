# Integritetspolicy för Storyblocks

Senast uppdaterad: 4 december 2026

Storyblocks är en gratis skrivapp för barn i förskoleklass till årskurs 3. Vi samlar in så lite som möjligt, säljer aldrig data, visar ingen reklam och använder inga analysverktyg från tredje part.

## Vem ansvarar?
Storyblocks är ett projekt av **Daniel (Danne) Nagy**. Kontaktuppgifter finns på **[dannenagy.com](https://dannenagy.com)**.

När en skola använder Storyblocks med konton (klasser och elevinloggning) är skolans huvudman *personuppgiftsansvarig* för elevernas uppgifter, och Storyblocks är *personuppgiftsbiträde*. Vi skriver gärna ett personuppgiftsbiträdesavtal – hör av dig.

## 1. Appen utan konto – så fungerar den i dag
Den publicerade versionen av Storyblocks har inga konton. Allt barnet gör – böcker, gjorda övningar, inställningar och lärloggen – sparas **bara i webbläsaren på enheten**. Ingenting skickas till oss. Det försvinner om webbläsarens data rensas, och kan raderas under *För lärare → Radera all lokal data*.

## 2. Lärloggen
Lärloggen mäter hur skrivandet växer: antal ord per mening, stödnivå, ledtrådar och försök. Den sparas **bara på enheten** och skickas inte till oss. Läraren kan ladda ner en anonym CSV-fil med bara siffror och en slumpad kod för enheten – inga namn och inga meningar.

## 3. Anmälan som testklass
När en lärare anmäler intresse sparar vi namn, e-post i jobbet, skola, kommun, roll, årskurs och ett valfritt meddelande, samt tidpunkten för samtycket. Vi använder uppgifterna bara för att kontakta er om testperioden. De raderas när testperioden är slut och delas inte med någon annan.

Den lagliga grunden är samtycke, som du kan återkalla när som helst via kontaktuppgifterna på dannenagy.com.

Landningssidan är publicerad via **claude.ai** (Anthropic). Anmälan sparas i sidans egen databas där, kopplad till det claude.ai-konto som skickar den. Anthropic är därmed underleverantör för lagringen.

## 4. Uppläsning
Storyblocks läser upp text med **webbläsarens inbyggda röster**. Vi skickar ingen text till någon rösttjänst. Men vissa webbläsare använder röster som körs på webbläsartillverkarens servrar (till exempel Googles röster i Chrome). Då skickar webbläsaren texten som ska läsas upp – övningstexten eller elevens mening – till tillverkaren. Uppläsningen går att stänga av i inställningarna.

## 5. När skolor får konton
Storyblocks har stöd för konton som körs på en egen server. Det är inte i drift ännu. Innan det startar uppdateras den här policyn med var servern finns. Så här kommer det att fungera:

| Vem | Vad som sparas | Varför |
|---|---|---|
| Lärare | E-post, visningsnamn, lösenord (bara som krypterad hash) | För att logga in och hantera sina klasser |
| Elev | Smeknamn, vald figur, bildkod (bara som krypterad hash), klass | För att eleven ska kunna logga in utan e-post |
| Elev | Egna böcker och vilka övningar som är gjorda | För att arbetet ska finnas kvar mellan lektioner och enheter |
| Alla | Inloggningssession (bara som hash) | För att hålla användaren inloggad – lärare 12 timmar, elever 8 timmar |
| Alla | Logg över *vem som gjorde vad*, aldrig innehållet | Säkerhet och felsökning |

Vi sparar **aldrig** elevers e-post, efternamn, personnummer eller foton. Läraren kan exportera och radera varje elevs data direkt i appen, och raderingen tar bort böcker, framsteg och sessioner på en gång.

## 6. Säkerhet
Lösenord, bildkoder och sessioner lagras som hashar. Inloggningscookien kan inte läsas av skript eller skickas av andra webbplatser. Upprepade inloggningsförsök stoppas. All kod är öppen och kan granskas av vem som helst: [github.com/DannyNagyAI/enok](https://github.com/DannyNagyAI/enok).

## 7. Dina rättigheter
Du har rätt att få veta vilka uppgifter vi har om dig eller ditt barn, att få dem rättade eller raderade, och att invända mot behandlingen. Kontakta oss via dannenagy.com. Gäller det ett elevkonto vänder du dig i första hand till skolan. Om du är missnöjd kan du klaga hos Integritetsskyddsmyndigheten (IMY), [imy.se](https://www.imy.se).

## 8. Cookies och lokal lagring
Storyblocks använder inga spårnings- eller reklamcookies. Arbetet sparas i webbläsarens lokala lagring (localStorage) på enheten. Med konto tillkommer en nödvändig cookie för inloggning.
