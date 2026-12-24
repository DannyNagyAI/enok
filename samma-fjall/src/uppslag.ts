import { ORD, type Replik } from './bjorn/ord';
import { ORD as EORD, type Replik as ERep } from './skog/ord';
import { ORD as UORD, type Replik as URep } from './utter/ord';
import { ORD as XORD, type Replik as XRep } from './lax/ord';

const SKOLA = ['Passar biologin i årskurs 1–3: årstider, djurs anpassningar och enkla näringskedjor.', 'Läroplanen, Lgr22', 'https://www.skolverket.se/download/18.11f7c7851925054d8c642/1727947566208/pdf13074.pdf'] as const;

/* Ett uppslag i naturboken för ett djur med egen sida: det barnet har upptäckt, något att prova på riktigt, och en del för vuxna med källor.
   Samma sida hemma och i skolan. Nya djur följer samma mall. Varje påstående finns i FAKTA.md. */
export type BjornBild = Extract<Replik, 'b_hink' | 'b_res' | 'b_myra' | 'b_annan' | 'b_skygg' | 'b_ide'>;
export const BJORN = {
  namn: 'Brunbjörn', plats: 'Björnen i spelet bor på Sonfjället i Härjedalen.',
  allt: [['b_hink', 'Sex hinkar bär', 'Ät upp ett helt bärställe'], ['b_res', 'Nosen', 'Tryck och vädra'], ['b_myra', 'Myrstacken', 'Följ doften som sticker'], ['b_annan', 'En annan björn', 'Följ den rosa doften'], ['b_skygg', 'Skygg', 'Ät vid fyra bärställen'], ['b_ide', 'Idet', 'Ät dig mätt och gå hem']] as const satisfies readonly (readonly [BjornBild, string, string])[],
  prova: { namn: 'Var björnens nos!', text: ['En blundar. En annan håller fram något som luktar, kanske en citron, en kvist eller en bit bröd.', 'Vad är det? Byt sedan plats!'] },
  vuxen: {
    kort: 'Barnet är en björn om hösten: väljer vilken doft den vill följa, äter sig rund och går i ide. Spela ensam, två vid samma skärm eller hela klassen framför en stor. Turas om att välja doft.',
    fragor: [
      ['Vilket sinne använder du mest? Vilket använder björnen?', 'Nosen är björnens viktigaste sinne. Den hör också bra, men ser troligen lite sämre än vi.'],
      ['Varför äter björnen så mycket på hösten?', 'I idet varken äter eller dricker den. Den lever på sitt fett tills våren kommer.'],
      ['Varför tror du att björnar gnider sig mot träd?', 'Det kan vara ett sätt att markera. I spelet gissar björnen att det är en hälsning.'],
    ] as const,
    enkelt: 'Dofter syns inte på riktigt, färgerna är vårt sätt att visa dem. Och björnen äter sig rund under många veckor, inte på en dag.',
    skola: SKOLA,
    kallor: [
      ['De 5 stora: björnens biologi', 'https://www.de5stora.com/om-rovdjuren/artfakta/brunbjorn/bjornens-biologi/'],
      ['De 5 stora: varför björnar gnider sig mot träd', 'https://www.de5stora.com/fragor-svar/bjorn/jag-gor-ett-skolarbete-om-brunbjornar-och-hoppas-att-ni-k/'],
      ['Naturhistoriska riksmuseet: brunbjörn', 'https://www.nrm.se/fakta-om-naturen/djur/daggdjur/rovdjur/brunbjorn'],
      ['Länsstyrelsen: Sonfjället, björnens hemvist', 'https://www.lansstyrelsen.se/download/18.2e0f9f621636c8440271a859/1527766651086/Sonfjallet-folder-SE.pdf'],
      ['Naturskyddsföreningen: studera myror', 'https://www.naturskyddsforeningen.se/inspiration-tips-och-verktyg/studera-myror-och-upptack-myrstackens-hemligheter/'],
    ] as const,
  },
};
/** Fjällrävens uppslag. Bilderna och orden finns i bok.ts, här är det man provar på riktigt och delen för vuxna. */
export const RAV = {
  plats: 'Räven i spelet bor vid Helags i Härjedalen.',
  prova: { namn: 'Var rävens öron!', text: ['En blundar. En annan smyger ut i rummet och krafsar tyst med naglarna. Peka dit ljudet kommer ifrån!', 'Kupa händerna bakom öronen och prova igen. Blir det lättare?'] },
  vuxen: {
    kort: 'Barnet är en fjällräv: letar med öronen, smyger, hoppar och bär hem mat till valparna. Spela ensam, två vid samma skärm eller hela klassen framför en stor. Låt gärna alla blunda och peka dit det krafsar. Det går också att spela utan ljud.',
    fragor: [
      ['Hur hittar räven något som den inte ser?', 'Med öronen. Den står alldeles stilla och vrider på huvudet tills den vet var ljudet kommer ifrån.'],
      ['Vad händer när det finns få lämlar?', 'Då blir valparna färre. Riktigt dåliga lämmelår föds det ibland inga alls.'],
      ['Vad kan vi göra för fjällräven?', 'Ta med matrester och skräp hem från fjället. Annars lockas rödräven dit, och den tar både mat och plats.'],
    ] as const,
    enkelt: 'Ljud syns inte på riktigt, vågorna i snön är vårt sätt att visa dem. Och lämlar lever mest under snön på vintern. I spelet är det höst, så räven letar i en snöfläck.',
    skola: SKOLA,
    kallor: [
      ['Arctic Focus: så jagar fjällräven i snö (på engelska)', 'https://www.arcticfocus.org/stories/how-do-arctic-foxes-hunt-snow/'],
      ['Felles Fjellrev: om fjällräven', 'https://www.fellesfjellrev.se/om-fjallraven/'],
      ['Naturhistoriska riksmuseet: fjällräv', 'https://www.nrm.se/fakta-om-naturen/djur/daggdjur/rovdjur/fjallrav'],
      ['Naturskyddsföreningen: lär dig mer om fjällräven', 'https://www.naturskyddsforeningen.se/artiklar/lar-dig-mer-om-fjallraven/'],
    ] as const,
  },
};
/** Fjällämmelns uppslag. */
export const LAMMEL = {
  plats: 'Lämmeln i spelet bor vid Helags i Härjedalen.',
  prova: { namn: 'Akta skuggan!', text: ['En är örn. Alla andra är lämlar som äter gräs på golvet. En kudde eller en matta är hålet.', 'När örnen ropar ”skugga!” springer alla hem. Hinner du?'] },
  vuxen: {
    kort: 'Barnet är en lämmel: äter mossa, skriker åt räven, lyssnar efter steg i gräset, håller koll på himlen och springer hem till ungarna. Spela ensam, två vid samma skärm eller hela klassen framför en stor. Låt någon annan hålla utkik efter skuggan.',
    fragor: [
      ['Hur kan lämmeln veta att räven kommer innan den syns?', 'Den hör den. Lämlar har bra hörsel. Vad kan du höra, fast du inte ser det?'],
      ['Varför är lämmeln viktig, fast den är så liten?', 'Många äter den. År med gott om lämlar får både räven och örnen fler ungar.'],
      ['Hur kan snön vara bra för ett så litet djur?', 'Under den gräver lämmeln gångar, äter och får ungar. Men om det regnar på vintern blir snön till is, och då är maten svår att nå.'],
      ['Vad gör lämmeln när den möter någon mycket större?', 'Den skriker och står på sig, även mot vandrare. Möter du en, titta på håll och låt den vara.'],
    ] as const,
    enkelt: 'Riktiga lämlar är mest vakna på natten, men syns på dagen när de är många. Ljud syns inte på riktigt, vågen i gräset är vårt sätt att visa var det kommer ifrån. Och isen som växer inne i boet är en bild av vad som händer i snön ovanför.',
    skola: SKOLA,
    kallor: [
      ['SLU Artdatabanken: fjällämmel', 'https://artfakta.se/taxa/206021/information'],
      ['Animal Diversity Web: lämmelns hörsel (på engelska)', 'https://animaldiversity.org/accounts/Lemmus_lemmus/'],
      ['SVT: lämmelår bra för fjällräven', 'https://www.svt.se/nyheter/lokalt/vasterbotten/lammelar-bra-for-fjallraven'],
      ['Felles Fjellrev: vinterregn och is', 'https://www.fellesfjellrev.se/om-fjallraven/'],
    ] as const,
  },
};
/** Kungsörnens uppslag. */
export const ORN = {
  plats: 'Örnen i spelet bor vid Helags i Härjedalen.',
  prova: { namn: 'Hur bred är en örn?', text: ['Mät upp två meter på golvet. Så långt är det mellan örnens vingspetsar.', 'Lägg dig bredvid och sträck ut armarna. Hur många får plats under vingarna?'] },
  vuxen: {
    kort: 'Barnet är en kungsörn: flyger hem till boet, landar på Helags, jagar ripa och får höra vad som hotar. Spela ensam, två vid samma skärm eller hela klassen framför en stor. Turas om att flyga.',
    fragor: [
      ['Kan du se en fågel på andra sidan sjön? Kan örnen?', 'Örnens ögon är mycket skarpare än våra, bland de skarpaste som finns. Därför kan den hitta mat på långt håll.'],
      ['Hur kan örnen flyga så länge utan att flaxa?', 'Den glider. När varm luft stiger längs berget följer örnen med uppåt.'],
      ['Vad är farligast för en örn?', 'Oftast något som människor gör, som tåg, bilar och kraftledningar. Forskare undersökte 503 döda kungsörnar. Minst 72 procent hade dött av sådant.'],
      ['Vad betyder fridlyst?', 'Att djuret är skyddat, så att man inte får jaga det. Kungsörnen fridlystes 1924, när det fanns få kvar. Nu är de ungefär 700 par i Sverige.'],
    ] as const,
    enkelt: 'En riktig kungsörn är nästan tyst i luften. Och de flesta kungsörnar bygger sitt bo i ett träd. Bara ibland ligger det på en klippa, som i spelet. Den runda blicken på himlen visar mycket mer än en örn kan se.',
    skola: SKOLA,
    kallor: [
      ['Naturhistoriska riksmuseet: kungsörn', 'https://www.nrm.se/fakta-om-naturen/djur/faglar/kungsorn'],
      ['Skånes Djurpark: kungsörnens ögon', 'https://www.skanesdjurpark.se/djur/kungsorn'],
      ['Lunds universitet: rovfåglars syn', 'https://www.naturvetenskap.lu.se/artikel/falken-ser-bytet-tydligt-i-over-350-kmh'],
      ['Kungsörn Sverige: fakta om kungsörnen', 'http://www.kungsorn.se/styled/index.html'],
      ['Sveriges Radio: vad kungsörnar dör av', 'https://www.sverigesradio.se/artikel/5214859'],
    ] as const,
  },
};
/** Djuren som har ett helt uppslag. */
export type EkorrBild = Extract<ERep, 'e_latt' | 'e_nott' | 'e_svans' | 'e_klart' | 'e_topp' | 'm_tunn'>;
export const EKORRE = {
  namn: 'Ekorre', plats: 'Ekorren i spelet bor i Ljungdalen, byn nedanför Helags. Riktiga ekorrar finns i hela Sverige.',
  allt: [['e_latt', 'Lätt och modig', 'Hoppa till tre grenar'], ['e_nott', 'Gömda nötter', 'Samla till boet'], ['e_svans', 'Svansen', 'Bär hem tre saker'], ['e_klart', 'Boet', 'Bygg klart boet'], ['e_topp', 'Utsikten', 'Klättra till toppen'], ['m_tunn', 'Mården', 'Spring från mården']] as const satisfies readonly (readonly [EkorrBild, string, string])[],
  prova: { namn: 'Göm som en ekorre!', text: ['Göm fem kottar eller knappar, en på varje ställe. Gör sedan något helt annat en stund.', 'Hur många hittar du igen? Kan du hitta en som någon annan har gömt?'] },
  vuxen: {
    kort: 'Barnet är en ekorre på hösten: hoppar mellan träden, samlar till ett bo, klättrar upp i toppen och håller undan för mården. Spela ensam, två vid samma skärm eller hela klassen framför en stor. Turas om att hoppa.',
    fragor: [
      ['Vad har ekorren sin långa svans till?', 'Den hjälper ekorren att hålla balansen. När ekorren sitter och äter kan den vika upp svansen tätt mot ryggen.'],
      ['Varför tror du att ekorren gömmer nötterna på så många ställen?', 'Ekorren gömmer en eller två i taget. Kanske är det bra om någon annan hittar ett gömställe, för då finns de andra kvar.'],
      ['Vad skulle du bygga ett varmt bo av?', 'Ekorren tar torra grenar ytterst. Innanför lägger den barkstrimlor, mossa, lav och torrt gräs.'],
    ] as const,
    enkelt: 'Ett riktigt bo tar längre tid att bygga än sex saker. Att tunna grenar viker sig för mården är vår egen slutsats, för den väger mer. Och en riktig mård fångar ibland en ekorre.',
    skola: SKOLA,
    kallor: [
      ['Naturhistoriska riksmuseet: ekorre', 'https://www.nrm.se/fakta-om-naturen/djur/daggdjur/gnagare/ekorre'],
      ['SLU Artdatabanken: ekorre', 'https://artfakta.se/taxa/102606'],
      ['SLU Artdatabanken: skogsmård', 'https://artfakta.se/taxa/206033'],
    ] as const,
  },
};
export type UtterBild = Extract<URep, 'u_kana' | 'u_vatten' | 'u_sten' | 'u_lya' | 'u_dyk' | 'u_morr'>;
export const UTTER = {
  namn: 'Utter', plats: 'Uttern i spelet bor i Skuleskogens nationalpark vid Höga kusten. På vintern kan man hitta utterspår där.',
  allt: [['u_kana', 'Skutt och kana', 'Kana en lång bit'], ['u_vatten', 'Öppet vatten', 'Stanna där bäcken porlar'], ['u_sten', 'Doftstenen', 'Gå till stenen efter skrevan'], ['u_lya', 'Lyan', 'Leta i strandkanten'], ['u_dyk', 'Stängda öron', 'Dyk ner i vaken'], ['u_morr', 'Morrhåren', 'Fånga en fisk åt ditt syskon']] as const satisfies readonly (readonly [UtterBild, string, string])[],
  prova: { namn: 'Var utterns morrhår!', text: ['Blunda och håll handen stilla nära ett skrivbord eller en stol. En annan viftar försiktigt med ett papper bredvid.', 'Känner du varifrån luften kommer? Så känner uttern fisken i vattnet.'] },
  vuxen: {
    kort: 'Barnet är en utter en vintermorgon: kanar, stannar och går dit det vill, hittar lyan och dyker efter fisk under isen. Spela ensam, två vid samma skärm eller hela klassen framför en stor. Byt spelare när uttern kommer upp ur vaken.',
    fragor: [
      ['Hur kan man se att en utter har varit här?', 'I snön skuttar den några steg och kanar en bit, om och om igen. Spåren följer ofta bäckar och börjar eller slutar vid öppet vatten.'],
      ['Varför behöver uttern vatten som inte fryser?', 'Den äter mest fisk. Är allt täckt av is når den inte maten. Därför håller den sig vid strömmande vatten eller vid kusten.'],
      ['Uttrarna var nästan borta. Vad gjorde att de kom tillbaka?', 'De fridlystes 1968 och giftet PCB förbjöds. Människor har också lagat våtmarker och byggt vägar där uttrar kan gå under broarna. I dag är biltrafiken ett stort hot.'],
    ] as const,
    enkelt: 'Backen är byggd för spelets skull, men skärgården utanför är den riktiga. De två i spelet är nästan vuxna syskon. Att den ena får den första fisken är vår berättelse. Bubblorna som visar fisken är vårt sätt att visa vad morrhåren känner.',
    skola: SKOLA,
    kallor: [
      ['Naturhistoriska riksmuseet: utter', 'https://www.nrm.se/fakta-om-naturen/djur/daggdjur/rovdjur/utter'],
      ['SLU Artdatabanken: utter', 'https://artfakta.se/taxa/100077/information'],
      ['Skansen: utter', 'https://www.skansen.se/se-och-gora/djurpark/djuren/utter/'],
      ['Världsnaturfonden: fakta om uttrar', 'https://www.wwf.se/djur/arter/utter/'],
      ['Rivers of LIFE: snön berättar om utterns liv', 'https://www.riversoflife.se/snon-berattar-om-utterns-liv/'],
      ['Sveriges nationalparker: Skuleskogen', 'https://www.sverigesnationalparker.se/upptack-nationalparkerna/skuleskogens-nationalpark/'],
    ] as const,
  },
};
export type LaxBild = Extract<XRep, 'x_vila' | 'x_lukt' | 'x_fall' | 'x_rakna' | 'x_host' | 'x_agg'>;
export const LAX = {
  namn: 'Lax', plats: 'Laxen i spelet simmar i Kalix älv, förbi Jockfall i Norrbotten.',
  allt: [['x_vila', 'Bakom stenen', 'Vila där det är lugnt'], ['x_lukt', 'Lukten av hemma', 'Simma till vägskälet'], ['x_fall', 'Jockfall', 'Simma ända till dånet'], ['x_rakna', 'Räknad', 'Hitta trappan i fallet'], ['x_host', 'Höstdräkten', 'Simma förbi fallet'], ['x_agg', 'Äggen i gruset', 'Gräv en grop hemma']] as const satisfies readonly (readonly [LaxBild, string, string])[],
  prova: { namn: 'Hitta hem med näsan!', text: ['Ställ fram tre muggar med något som luktar, till exempel kaffe, apelsin och tvål. Lukta på en av dem och kom ihåg den.', 'Blunda medan någon annan flyttar runt muggarna. Hittar du tillbaka till din?'] },
  vuxen: {
    kort: 'Barnet är en lax på väg hem: simmar mot strömmen, vilar bakom stenar, följer lukten, hoppar i Jockfall och lägger sina ägg på hösten. Spela ensam, två vid samma skärm eller hela klassen framför en stor. Byt spelare vid fallet.',
    fragor: [
      ['Hur hittar laxen hem till älven där den föddes?', 'Troligen med luktsinnet. Den dras starkt tillbaka till sin egen älv, ofta till samma sträcka.'],
      ['Varför har människor byggt en trappa i ett vattenfall?', 'Fallet är nio meter högt. Trappan byggdes 1980 för att hjälpa lax och öring förbi. Där räknas också fiskarna med kamera.'],
      ['Vad äter laxen på resan upp i älven?', 'Ingenting. Den har ätit sig stor i havet och lever på det den har sparat.'],
    ] as const,
    enkelt: 'Lukten syns som guld, och det gör den inte på riktigt. Fallet är delat i tre steg och trappan är mycket kortare än den riktiga, som är 103 meter. De flesta laxar tar trappan. En hona lägger omkring 10 000 ägg, i spelet syns 46.',
    skola: SKOLA,
    kallor: [
      ['Länsstyrelsen Norrbotten: fiskräkning i Jockfall', 'https://www.lansstyrelsen.se/norrbotten/djur/fiske/fiskeutredning/fiskrakning.html'],
      ['SLU Artdatabanken: lax', 'https://artfakta.se/taxa/100126'],
      ['Havet.nu: laxen som hittar hem', 'https://www.havet.nu/havsutsikt/artikel/laxen-som-hittar-hem'],
      ['Havs- och vattenmyndigheten: lax', 'https://www.havochvatten.se/arter-och-livsmiljoer/arter-och-naturtyper/lax.html'],
    ] as const,
  },
};
export const UPPSLAG = { ekorre: EKORRE, bjorn: BJORN, utter: UTTER, lax: LAX, rav: RAV, lammel: LAMMEL, orn: ORN };
/** Orden med starttider, i samma takt som när djuret pratar. När rösten är inläst följer de den i stället. */
export function rader(k: BjornBild | EkorrBild | UtterBild | LaxBild): [number, (readonly [number, string])[]] { const [T, ph] = (k in EORD ? EORD[k as EkorrBild] : k in UORD ? UORD[k as UtterBild] : k in XORD ? XORD[k as LaxBild] : ORD[k as BjornBild]) as readonly [number, readonly (readonly [number, string])[]]; if (T) return [T, [...ph]]; let t = .1; const u = ph.map(([, s]) => { const f = [t, s] as const; t += s.length * .066 + .55; return f; }); return [t, u]; }
