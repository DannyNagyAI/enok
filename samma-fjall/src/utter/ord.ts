/* Det uttern säger. Ingen röst är inläst än (0 = ingen ljudfil): orden visas i takt, med små ljud till.
   Lägg en fil med samma namn i utter-rost/ och skriv in längd och starttider, så hörs rösten. Varje påstående finns med källa i FAKTA.md. */
export const ORD = {
  u_hej: [0, [[0, 'Hej! Jag är en utter.'], [0, 'Kom, så kanar vi ner till havet!']]],
  u_kana: [0, [[0, 'Så här reser jag i snön:'], [0, 'några skutt, och sedan en kana på magen!']]],
  u_vatten: [0, [[0, 'Hör du? Det porlar!'], [0, 'På vintern behöver jag vatten som inte har frusit.'], [0, 'Annars får jag ingen mat.']]],
  u_sten: [0, [[0, 'Här bajsar vi, högst upp på stenen!'], [0, 'Lukten berättar för andra uttrar vem som bor här.']]],
  u_lya: [0, [[0, 'Välkommen in i vår lya!'], [0, 'Det är en håla i strandkanten, nära vattnet.'], [0, 'Här vilar vi i lugn och ro.']]],
  u_dyk: [0, [[0, 'När jag dyker stänger jag öronen och näsan.'], [0, 'Och den tjocka pälsen håller mig varm!']]],
  u_morr: [0, [[0, 'Det är mörkt under isen.'], [0, 'Men med morrhåren känner jag var fisken är.']]],
  u_slut: [0, [[0, 'Titta, en gråsäl!'], [0, 'Förr var vi uttrar nästan borta från Sverige.'], [0, 'Nu blir vi fler igen!']]],
} as const;
export type Replik = keyof typeof ORD;
export const FIL = Object.fromEntries(Object.entries(import.meta.glob('../../utter-rost/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>).map(([k, v]) => [k.replace(/.*\/|\.mp3$/g, ''), v]));
