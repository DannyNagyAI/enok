// Sanity check of the hand-written answer keys: every exercise must be solvable with its blocks.
import { SENTENCES } from '../src/data/sentences.ts'
import { WORDS } from '../src/data/words.ts'
import { tokenize, normalise } from '../src/lib/words.ts'
import { ALL_STONES } from '../src/data/path.ts'
import { spellCheck } from '../src/lib/spell.ts'

let bad = 0
const fail = (id: string, m: string) => (bad++, console.log('✗', id, m))
const bag = (a: string[]) => a.map((t) => t.toLowerCase()).sort().join('|')

for (const ex of SENTENCES) {
  const first = tokenize(ex.answers[0])
  if (ex.type === 'build' || ex.type === 'write' || ex.type === 'combine') {
    // Level 1–2 build from answers[0] + extra; write-only alternatives may differ.
    const pool = [...first, ...(ex.extra ?? [])].map((t) => t.toLowerCase())
    for (const a of ex.type === 'write' ? [ex.answers[0]] : ex.answers) {
      const t = tokenize(a)
      if (t.length !== first.length) fail(ex.id, `alt answer length differs: ${a}`)
      const left = [...pool]
      for (const x of t) {
        const k = left.indexOf(x.toLowerCase())
        if (k < 0) fail(ex.id, `"${x}" not available for ${a}`)
        else left.splice(k, 1)
      }
    }
    void bag
  }
  if (ex.type === 'missing' || ex.type === 'punct') {
    const start = ex.start!.split(/\s+/).flatMap((w) => tokenize(w))
    for (const a of ex.answers) {
      const t = tokenize(a)
      if (t.length !== start.length) fail(ex.id, `length mismatch ${a}`)
      start.forEach((s, i) => {
        if (s === '_') {
          if (!ex.extra!.some((o) => (ex.type === 'punct' ? o === t[i] : normalise(o) === normalise(t[i])))) fail(ex.id, `gap option missing for ${a}`)
        } else if (normalise(s) !== normalise(t[i])) fail(ex.id, `fixed word differs: ${s} vs ${t[i]}`)
      })
    }
  }
  if (ex.type === 'silly' || ex.type === 'longer' || ex.type === 'describe') {
    const pool = [...tokenize(ex.start!), ...(ex.extra ?? [])].map((t) => t.toLowerCase())
    for (const a of ex.answers) {
      const left = [...pool]
      for (const t of tokenize(a)) {
        const k = left.indexOf(t.toLowerCase())
        if (k < 0) fail(ex.id, `"${t}" not available for ${a}`)
        else left.splice(k, 1)
      }
      if (ex.type === 'silly' && tokenize(a).length !== tokenize(ex.start!).length) fail(ex.id, 'silly length')
    }
  }
  if (ex.type === 'choose' && !ex.columns?.length) fail(ex.id, 'no columns')
  if (ex.type === 'combine' && (ex.sources?.length ?? 0) < 2) fail(ex.id, 'combine needs two sources')
}
for (const w of WORDS) {
  if (w.type === 'missingLetter' && !w.options!.includes(w.word![w.gap!])) fail(w.id, 'letter option missing')
  if (w.type === 'compound' && w.parts!.join('') !== w.word) fail(w.id, 'parts do not form word')
  if ((w.type === 'spelling') && !w.options!.includes(w.word!)) fail(w.id, 'spelling missing')
  if (w.type === 'rhyme' && !w.rhymeOptions!.some((o) => o.word === w.word)) fail(w.id, 'rhyme missing')
}
for (const st of ALL_STONES) {
  const pool = st.kind === 'sentences' ? SENTENCES : WORDS
  for (const id of st.ids) if (!pool.some((x) => x.id === id)) fail(st.id, `unknown exercise ${id}`)
}
// Ordmagi: every word must exist as a picture, every mission must be reachable and not already solved.
{
  const { SUBJECTS, PLACES, MISSIONS, START, ADJ_MAP, VERB_MAP, WORLD_MAP, PREPS, missionDone, sentence, toggleAdj } = await import('../src/lib/wordworld.ts')
  const { STICKER_MAP } = await import('../src/art/stickers.tsx')
  for (const id of [...SUBJECTS, ...PLACES]) if (!STICKER_MAP[id]) fail('ordmagi', `figuren ${id} finns inte`)
  for (const m of MISSIONS) {
    const g = m.goal
    if (missionDone(m, START)) fail(m.id, 'uppdraget är redan klart från start')
    if (g.subject && !(SUBJECTS as readonly string[]).includes(g.subject)) fail(m.id, `${g.subject} går inte att välja som Vem`)
    if (g.place && !(PLACES as readonly string[]).includes(g.place)) fail(m.id, `${g.place} går inte att välja som plats`)
    if (g.verb && !VERB_MAP[g.verb]) fail(m.id, `verbet ${g.verb} saknas`)
    if (g.prep && !PREPS.some((p) => p.id === g.prep)) fail(m.id, `${g.prep} saknas`)
    if (g.world && !WORLD_MAP[g.world]) fail(m.id, `världen ${g.world} saknas`)
    for (const a of g.adjs ?? []) if (!ADJ_MAP[a]) fail(m.id, `adjektivet ${a} saknas`)
  }
  // Grammar spot checks: den/det + adjective + definite noun
  const s1 = sentence(toggleAdj({ ...START, subject: 'castle' }, 'stora'))
  if (s1 !== 'Det stora slottet sover.') fail('ordmagi', `fel grammatik: ${s1}`)
  const s2 = sentence(toggleAdj({ ...START, subject: 'dragon' }, 'röda'))
  if (s2 !== 'Den röda draken sover.') fail('ordmagi', `fel grammatik: ${s2}`)
  // Bildgåtan: every generated riddle is a real, grammatical sentence and fits in the picture
  const ww = await import('../src/lib/wordworld.ts')
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 400; i++) {
    const level = 1 + (i % 4)
    const r = ww.makeRiddle(level, rand)
    if (ww.sameState(r, START)) fail('gåta', 'samma som startbilden')
    if (level >= 3 && (!r.place || r.place === r.subject)) fail('gåta', `ogiltig plats: ${ww.sentence(r)}`)
    const l = ww.layout(r)
    for (const p of [l.subject, l.place].filter(Boolean) as { x: number; y: number; size: number }[])
      if (p.y - p.size < -40 || p.x < -20 || p.x > 820) fail('gåta', `hamnar utanför bilden: ${ww.sentence(r)}`)
  }
  // Ordmagi in Norwegian and English: every word has a translation, and the grammar holds
  const { LEX } = await import('../src/lib/wordworld-lang.ts')
  for (const lang of ['nb', 'en'] as const) {
    const L = LEX[lang]
    for (const id of [...SUBJECTS, ...PLACES]) if (!L.noun[id]) fail(`ordmagi:${lang}`, `substantivet ${id} saknar översättning`)
    for (const id of Object.keys(ADJ_MAP)) if (!L.adj[id]) fail(`ordmagi:${lang}`, `adjektivet ${id} saknar översättning`)
    for (const id of Object.keys(VERB_MAP)) if (!L.verb[id]) fail(`ordmagi:${lang}`, `verbet ${id} saknar översättning`)
    for (const p of PREPS) if (!L.prep[p.id]) fail(`ordmagi:${lang}`, `${p.id} saknar översättning`)
    for (const id of Object.keys(WORLD_MAP)) if (!L.world[id]) fail(`ordmagi:${lang}`, `världen ${id} saknar översättning`)
    for (const m of MISSIONS) if (!m.tr?.[lang]) fail(m.id, `uppdraget saknar text på ${lang}`)
  }
  const big = (s: typeof START) => toggleAdj(toggleAdj(s, 'stora'), 'röda')
  const scene = { ...START, subject: 'dragon', verb: 'flyger', prep: 'över', place: 'castle', world: 'space' as const }
  const expect: [string, string][] = [
    [sentence(big(scene), 'sv'), 'Den stora röda draken flyger över slottet i rymden.'],
    [sentence(big(scene), 'nb'), 'Den store røde dragen flyr over slottet i verdensrommet.'],
    [sentence(big(scene), 'en'), 'The big red dragon flies over the castle in space.'],
    [sentence(toggleAdj({ ...START, subject: 'egg' }, 'lilla'), 'nb'), 'Det lille egget sover.'],
    [sentence({ ...START, subject: 'rabbit', verb: 'springer', prep: 'bredvid', place: 'house' }, 'nb'), 'Kaninen løper ved siden av huset.'],
    [sentence({ ...START, subject: 'gift', verb: 'snurrar', prep: 'framför', place: 'tree' }, 'en'), 'The present spins in front of the tree.'],
    [sentence(START, 'en'), 'The cat sleeps.'],
  ]
  for (const [got, want] of expect) if (got !== want) fail('ordmagi', `fel grammatik: "${got}" (väntat "${want}")`)
  console.log(`Ordmagi: ${SUBJECTS.length} figurer, ${MISSIONS.length} uppdrag kontrollerade – på svenska, norska och engelska`)
  console.log('Bildgåtan: 400 slumpade gåtor kontrollerade')
}

// gentle spelling check in the write levels: near-misses and non-words are caught, own words are fine
{
  const k = ['Raketen', 'flyger', 'till', 'månen']
  const cases: [string, string | null][] = [
    ['Raketen flyer till månen.', 'flyger'],
    ['Rakten flyger till månen.', 'Raketen'],
    ['Raketen sdfg till månen.', ''],
    ['Raketen flyger till månen.', null],
    ['Raketen flyger till solen.', null],
    ['Jag gillar katter.', null],
  ]
  for (const [t, want] of cases) {
    const got = spellCheck(t, k)
    if ((got?.want ?? null) !== want) fail('stavning', `"${t}" gav ${JSON.stringify(got)}, väntat ${JSON.stringify(want)}`)
  }
  // every exercise's own answers must pass
  for (const ex of SENTENCES) for (const a of ex.answers) if (spellCheck(a.replace(/[{}]/g, ""), ex.answers.flatMap((x) => tokenize(x)))) fail(ex.id, `stavningskollen stoppar facit: ${a}`)
}

console.log(`${ALL_STONES.length} stenar på stigen. ${SENTENCES.length} meningsövningar, ${WORDS.length} ordövningar – ${bad ? bad + ' fel' : 'alla OK'}`)
process.exit(bad ? 1 : 0)
