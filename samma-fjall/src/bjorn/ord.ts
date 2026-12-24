/* Det björnen säger, med längd och starttider för rösten i bjorn-rost/. Rösten görs med verktyg/bjornrost.py: skriv om där och kör igen.
   Varje påstående finns med källa i FAKTA.md. */
export const ORD = {
  b_hej: [8.28, [[0.03, 'Hej! Jag är en brunbjörn.'], [2.64, 'Snart kommer vintern, och då ska jag sova.'], [5.9, 'Men först måste jag äta mig rund!']]],
  b_bar: [3.66, [[0.03, 'Mm! Jag känner lukten av blåbär.']]],
  b_hink: [6.66, [[0.03, 'På en enda dag kan jag äta lika mycket bär'], [3.27, 'som det får plats i sex stora hinkar!']]],
  b_mums: [2.98, [[0.03, 'Mums! Blåbär är gott.']]],
  b_tre: [3.11, [[0.03, 'Tre hinkar! Nu är jag halvvägs.']]],
  b_fem: [1.52, [[0.03, 'Bara en hink kvar!']]],
  b_res: [4.15, [[0.03, 'När jag reser mig ser jag bättre,'], [2.39, 'och nosen känner mer.']]],
  b_myra: [4.41, [[0.03, 'En myrstack! Myror är bland det bästa jag vet.']]],
  b_skygg: [8.39, [[0.03, 'Du ser mig nästan aldrig. Jag är skygg.'], [3.56, 'Men leta efter mina spår,'], [6.23, 'och rivmärken på träden!']]],
  b_klia: [4.70, [[0.03, 'Åh, vad skönt!'], [1.69, 'Björnar gnider gärna ryggen mot träd.']]],
  b_klart: [7.42, [[0.03, 'Sex hinkar! Nu är jag rund och mätt.'], [3.75, 'Titta, det snöar!'], [5.55, 'Kom, så går vi till mitt ide.']]],
  b_ide: [11.65, [[0.03, 'Jag har grävt mitt ide under en gammal myrstack.'], [4.04, 'Här sover jag ända till våren.'], [6.57, 'Jag varken äter eller dricker på hela vintern.'], [10.55, 'God natt!']]],
} as const;
export type Replik = keyof typeof ORD;
export const FIL = Object.fromEntries(Object.entries(import.meta.glob('../../bjorn-rost/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>).map(([k, v]) => [k.replace(/.*\/|\.mp3$/g, ''), v]));
