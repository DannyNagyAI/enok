/* Det björnen säger. Ingen röst är inläst än (0 = ingen ljudfil): orden visas i takt, med ett mjukt brummande till.
   Lägg en fil med samma namn i bjorn-rost/ och skriv in längd och starttider, så hörs rösten. Varje påstående finns med källa i FAKTA.md. */
export const ORD = {
  b_hej: [0, [[0, 'Hej! Jag är en brunbjörn.'], [0, 'Snart kommer vintern, och då ska jag sova.'], [0, 'Men först måste jag äta mig rund!']]],
  b_bar: [0, [[0, 'Mm! Jag känner lukten av blåbär.']]],
  b_hink: [0, [[0, 'På en enda dag kan jag äta lika mycket bär'], [0, 'som det får plats i sex stora hinkar!']]],
  b_mums: [0, [[0, 'Mums! Blåbär är gott.']]],
  b_tre: [0, [[0, 'Tre hinkar! Nu är jag halvvägs.']]],
  b_fem: [0, [[0, 'Bara en hink kvar!']]],
  b_res: [0, [[0, 'När jag reser mig ser jag bättre,'], [0, 'och nosen känner mer.']]],
  b_myra: [0, [[0, 'En myrstack! Myror är bland det bästa jag vet.']]],
  b_skygg: [0, [[0, 'Du ser mig nästan aldrig. Jag är skygg.'], [0, 'Men leta efter mina spår,'], [0, 'och rivmärken på träden!']]],
  b_klia: [0, [[0, 'Åh, vad skönt!'], [0, 'Björnar gnider gärna ryggen mot träd.']]],
  b_klart: [0, [[0, 'Sex hinkar! Nu är jag rund och mätt.'], [0, 'Titta, det snöar!'], [0, 'Kom, så går vi till mitt ide.']]],
  b_ide: [0, [[0, 'Välkommen in i mitt ide!'], [0, 'Jag har grävt det under en gammal myrstack.'], [0, 'Min bädd är av kvistar, ris och mossa.'], [0, 'Här sover jag ända till våren.'], [0, 'Jag varken äter eller dricker på hela vintern.'], [0, 'God natt!']]],
} as const;
export type Replik = keyof typeof ORD;
export const FIL = Object.fromEntries(Object.entries(import.meta.glob('../../bjorn-rost/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>).map(([k, v]) => [k.replace(/.*\/|\.mp3$/g, ''), v]));
