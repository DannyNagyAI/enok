// Sanity check of the hand-written answer keys: every exercise must be solvable with its blocks.
import { SENTENCES } from '../src/data/sentences.ts'
import { WORDS } from '../src/data/words.ts'
import { tokenize, normalise } from '../src/lib/words.ts'
import { ALL_STONES } from '../src/data/path.ts'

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
console.log(`${ALL_STONES.length} stenar på stigen. ${SENTENCES.length} meningsövningar, ${WORDS.length} ordövningar – ${bad ? bad + ' fel' : 'alla OK'}`)
process.exit(bad ? 1 : 0)
