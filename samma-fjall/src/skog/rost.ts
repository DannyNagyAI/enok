import { Prat } from '../prat';
import type { Sound } from '../sound';

/* Ekorrens röst. Varje replik är [längd, [när frasen börjar, det som sägs]]. Finns filen i skog-rost/ hörs rösten.
   Saknas den visas orden i samma takt, med ett litet tjatter till, så att en ny ljudfil bara är att lägga dit. */
const ORD = {
  e_hej: [6.06, [[.03, 'Hej! Jag är en ekorre.'], [2.05, 'Snart kommer vintern, och jag har inget bo!'], [4.80, 'Hjälper du mig att bygga?']]],
  e_leta: [0, [[0, 'Följ guldglittret! Där ligger något vi behöver.']]],
  t_mossa: [0, [[0, 'Titta, mossa! Den blir skön att ligga på.']]],
  t_kvist: [0, [[0, 'En torr kvist! Den blir vägg i boet.']]],
  t_bark: [0, [[0, 'Barkstrimlor! De håller värmen i boet.']]],
  t_lav: [0, [[0, 'Lav! Den stoppar draget.']]],
  t_gras: [0, [[0, 'Torrt gräs! Det blir en mjuk bädd.']]],
  t_hem: [0, [[0, 'Kom, nu bygger vi på boet!']]],
  e_latt: [0, [[0, 'Jag väger bara ungefär tre hekto.'], [0, 'Därför vågar jag mig ut på tunna grenar!']]],
  e_forst: [3.79, [[.03, 'Perfekt! Här, tätt intill stammen, ska boet sitta.']]],
  e_nott: [0, [[0, 'Jag gömmer nötter i marken. En här, och en där.'], [0, 'Vänta. Var var det nu igen?']]],
  e_svans: [0, [[0, 'Vet du vad svansen är bra till?'], [0, 'Den hjälper mig att hålla balansen.']]],
  e_snart: [2.14, [[.03, 'En sak till, sedan är det klart!']]],
  e_klart: [0, [[0, 'Åh, vad mysigt! Mossa, lav och gräs.'], [0, 'Nu får vintern komma.']]],
  e_upp: [0, [[0, 'Du, vill du se något fint?'], [0, 'Kom, vi klättrar ända upp i toppen!']]],
  e_topp: [0, [[0, 'Oj! Titta, hela skogen!'], [0, 'Och långt där borta ligger fjället.'], [0, 'Där bor lämmeln, räven och örnen.']]],
  e_orn: [0, [[0, 'Ser du? Där flyger den.'], [0, 'Nu sitter vi alldeles stilla.']]],
  e_slut: [0, [[0, 'Nästa gång du är i skogen, titta upp i granarna.'], [0, 'Kanske ser du ett bo!'], [0, 'Kom, nu hoppar vi!']]],
  m_se: [0, [[0, 'Sch! Ser du? En mård!'], [0, 'Tryck, så stampar jag och varnar de andra!']]],
  m_spring: [0, [[0, 'Nu hör hela skogen. Spring!']]],
  m_tunn: [0, [[0, 'Puh! Mården väger mycket mer än jag.'], [0, 'Tunna grenar är min bästa gömma.']]],
  m_bar: [0, [[0, 'Mården måste också äta.'], [0, 'På hösten tycker den om blåbär. Titta, där går den!']]],
} as const;
export type Replik = keyof typeof ORD;
const FIL = Object.fromEntries(Object.entries(import.meta.glob('../../skog-rost/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>).map(([k, v]) => [k.replace(/.*\/|\.mp3$/g, ''), v]));

export class Rost extends Prat<Replik> { constructor(ljud: Sound, box: HTMLElement, las: HTMLElement) { super(ljud, box, las, ORD, FIL, () => ljud.tjatter()); } }
