/* Det laxen säger. Ingen röst är inläst än (0 = ingen ljudfil): orden visas i takt, med små bubblor till.
   Lägg en fil med samma namn i lax-rost/ och skriv in längd och starttider, så hörs rösten. Varje påstående finns med källa i FAKTA.md. */
export const ORD = {
  x_hej: [0, [[0, 'Hej! Jag är en lax.'], [0, 'Nu ska jag hem till älven där jag föddes!']]],
  x_vila: [0, [[0, 'Skönt! Bakom stenen är det lugnt.'], [0, 'Här sparar jag krafter.']]],
  x_lukt: [0, [[0, 'Två vägar! Vilken är min?'], [0, 'Jag minns hur det luktar hemma. Följ guldet!']]],
  x_mat: [0, [[0, 'Jag äter ingenting på hela resan.'], [0, 'I havet åt jag mig stor och stark!']]],
  x_fall: [0, [[0, 'Hör du dånet? Det är Jockfall!'], [0, 'Nu måste vi hoppa.']]],
  x_trappa: [0, [[0, 'Oj! Den sista biten är högst.'], [0, 'Men titta! Människor har byggt en trappa åt oss.']]],
  x_rakna: [0, [[0, 'Le mot kameran!'], [0, 'Här räknas alla laxar som går i trappan.']]],
  x_host: [0, [[0, 'Sommaren går, och jag väntar i älven.'], [0, 'Nu är det höst. Titta, jag har bytt färg!']]],
  x_hem: [0, [[0, 'Här är det! Här föddes jag.'], [0, 'Nu gräver jag en grop åt mina ägg.'], [0, 'Hanen bredvid har fått krok på käken!']]],
  x_agg: [0, [[0, 'Sov gott i gruset, små ägg.'], [0, 'Vi ses kanske i havet!']]],
  x_slut: [0, [[0, 'Hej! Jag är alldeles nykläckt.'], [0, 'En dag är det min tur att simma till havet!']]],
} as const;
export type Replik = keyof typeof ORD;
export const FIL = Object.fromEntries(Object.entries(import.meta.glob('../../lax-rost/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>).map(([k, v]) => [k.replace(/.*\/|\.mp3$/g, ''), v]));
