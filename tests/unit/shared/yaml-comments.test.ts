/** Kommentare eines Kopfs in seiner neu geschriebenen Fassung (native-pull-requests/32). */
import { describe, expect, it } from 'vitest'
import { stringify } from 'yaml'
import { keepYamlComments, type MovedField } from '@src/shared/yaml-comments'
import { MAX_HEAD, readYamlHead } from '@src/shared/yaml-head'
import { commentPlaces, pathsIn, withComments } from './commented-head.testutil'

type Data = Record<string, unknown>
const text = (data: unknown): string => stringify(data, { lineWidth: 0 })
const read = (yaml: string) => readYamlHead(yaml, { ignore: 'errors', maxLength: 10 * MAX_HEAD })
const dataOf = (yaml: string) => read(yaml)?.data as Data
/** Der Kopf mit den Daten danach; ohne `after` bleiben sie. */
const keep = (old: string, after: unknown = dataOf(old), moved: MovedField[] = []) =>
  keepYamlComments({ old, next: text(after), read, moved })

describe('keepYamlComments', () => {
  it('gibt einen Kopf ohne Kommentar unverändert zurück, auch mit # in einem Text', () => {
    const next = 'a:   x\n'
    expect(keepYamlComments({ old: 'a: b#c\n', next, read })).toBe(next)
    expect(keepYamlComments({ old: 'a: "x # y"\nb: |\n  # z\n', next, read })).toBe(next)
  })

  // Je Zeile: wo ein Kommentar steht, und wo er in der Schreibweise des Schreibers bleibt.
  it.each([
    ['am Anfang und Ende', '# eins\n\n# zwei\na: 1\n# drei\n', '# eins\n\n# zwei\na: 1\n# drei\n'],
    ['hinter dem Schlüssel und dem Wert', 'a: # eins\n  x # zwei\n', '# eins\na: x # zwei\n'],
    ['zwischen Schlüssel und Wert', 'a:\n  # eins\n  "x"\nb: 1\n', '# eins\na: x\nb: 1\n'],
    ['unter einem leeren Feld', 'a:\n  # eins\nb: 1\n', 'a: null\n  # eins\nb: 1\n'],
    ['links neben einem leeren Feld', 'a:\n# eins\nb: 1\n', 'a: null\n# eins\nb: 1\n'],
    ['hinter | und unter dem Text', 'a: | # eins\n  x\n# zwei\nb: 1\n', 'a: | # eins\n  x\n# zwei\nb: 1\n'],
    ['nach |+ mit Leerzeilen', 'a: |+\n  x\n\n# eins\nb: 1\n', 'a: |+\n  x\n\n# eins\nb: 1\n'],
    ['hinter dem -', '- # eins\n  a: 1\n  # zwei\n- b\n', '# eins\n- a: 1\n  # zwei\n- b\n'],
    ['hinter - - ', '- - a # eins\n  # zwei\n  - b\n', '- - a # eins\n  # zwei\n  - b\n'],
    [
      'Liste ohne Einrückung',
      'a:\n- x # eins\n# zwei\n- y\n# drei\nb: 1\n',
      'a:\n  - x # eins\n  # zwei\n  - y\n# drei\nb: 1\n'
    ],
    ['nach dem letzten Feld', 'a:\n  b: 1\n  # eins\n# zwei\nc: 1\n', 'a:\n  b: 1\n  # eins\n# zwei\nc: 1\n'],
    [
      'in Klammern',
      'a: [ # eins\n  # zwei\n  x, # drei\n  y\n  # vier\n] # fünf\n',
      '# eins\na: # fünf\n  # zwei\n  - x # drei\n  - y\n  # vier\n'
    ],
    ['hinter innerer Klammer', 'a: [{b: 1}, # eins\n  {c: 1}] # zwei\n', 'a: # zwei\n  # eins\n  - b: 1\n  - c: 1\n'],
    ['in leeren Klammern', 'a: [ # eins\n  # zwei\n  ]\nb: 1\n', 'a: [] # eins\n  # zwei\nb: 1\n'],
    ['um einen Kopf in Klammern', '# eins\n{a: 1, # zwei\n b: 2} # drei\n', '# eins\na: 1 # zwei\nb: 2\n# drei\n'],
    ['um einen leeren Kopf', '# eins\n{}\n# zwei\n', '{}\n# eins\n# zwei\n'],
    ['neben Ankern und ?', '&x a: 1 # eins\n? b # zwei\n: 2\n', 'a: 1 # eins\nb: 2 # zwei\n'],
    ['bei einem Platzhalter als Schlüssel', '{x}: 1 # eins\n', '"{ x }": 1 # eins\n'],
    [
      'bei zwei Platzhaltern',
      '{x}: 1 # eins\n1: 2 # zwei\n{y}: 3 # drei\n',
      '"1": 2 # zwei\n"{ x }": 1 # eins\n"{ y }": 3 # drei\n'
    ],
    ['mit # im Text daneben', 'a: "# x" # eins\nb: y#z # zwei\n', 'a: "# x" # eins\nb: y#z # zwei\n']
  ])('behält Kommentare %s, auch beim zweiten Mal', (_name, old, expected) => {
    const once = keep(old)
    expect(once).toBe(expected)
    expect(keep(once!)).toBe(once)
  })

  it('erkennt verschobene, neue und entfernte Einträge einer Liste am Inhalt', () => {
    const old = 'a:\n  - x # x\n  - y # y\n  # über z\n  - z\n  # am Ende\n'
    expect(keep(old, { a: ['neu', 'z', 'x'] })).toBe('a:\n  - neu\n  # über z\n  - z\n  - x # x\n  # am Ende\n')
    expect(keep(old, { a: [] })).toBe('a: []\n  # am Ende\n')
    expect(keep(old, {})).toBe('{}\n')
  })

  it('erkennt einen Blocker am Verweis und eine Review an Person und Zeit, auch neben gleichen', () => {
    const old =
      'a:\n  - ref: x # eins\n    n: 1 # n\n  - ref: x # zwei\n    n: 2\nr:\n  - by: k\n    at: 1\n    s: a # s\n'
    const after = {
      a: [
        { ref: 'x', n: 2 },
        { ref: 'x', n: 3 }
      ],
      r: [
        { by: 'k', at: 2, s: 'a' },
        { by: 'k', at: 1, s: 'b' }
      ]
    }
    expect(keep(old, after)).toBe(
      'a:\n  - ref: x # zwei\n    n: 2\n  - ref: x # eins\n    n: 3 # n\nr:\n  - by: k\n    at: 2\n    s: a\n  - by: k\n    at: 1\n    s: b # s\n'
    )
  })

  it('setzt mehrere Kommentare eines Felds über und hinter seinen neuen Wert, nie in einen Text', () => {
    const old = 'a: 1 # hinter\n  # darunter\nb: 1\n'
    expect(keep(old, { a: 'x\ny\n', b: 1 })).toBe('# darunter\na: | # hinter\n  x\n  y\nb: 1\n')
    expect(keep(old, { a: { c: 1 }, b: 1 })).toBe('a: # hinter\n  c: 1\n  # darunter\nb: 1\n')
  })

  it('nimmt Kommentare mit, wenn ein Feld umzieht oder in einer Liste aufgeht', () => {
    const moved = [
      { from: ['alt'], to: [['neu', 'alt']] },
      { from: ['wer'], to: [['fehlt'], ['namen']], asItem: true }
    ]
    const old = '# über alt\nalt:\n  - x # x\nwer: Kim # kim\nalle: 1 # alle\n'
    expect(keep(old, { alt: ['x'], alle: 1, namen: ['rae', 'kim'], neu: { alt: ['x'] } }, moved)).toBe(
      'alt:\n  - x\nalle: 1 # alle\nnamen:\n  - rae\n  - kim # kim\nneu:\n  # über alt\n  alt:\n    - x # x\n'
    )
    expect(keep(old, { alle: 1 }, moved)).toBe('alle: 1 # alle\n')
  })

  it('lehnt einen Kopf ab, der sich nicht lesen lässt', () => {
    expect(keepYamlComments({ old: 'a: *b # x\n', next: 'a: 1\n', read })).toBeUndefined()
    expect(keepYamlComments({ old: 'a: 1 # x\n', next: 'a: *b\n', read })).toBeUndefined()
  })

  it('braucht für einen langen Kopf höchstens Sekunden', { timeout: 60_000 }, () => {
    const lines = Array.from({ length: 4000 }, (_, i) => `f${i}: [1] # x`).join('\n')
    const flow = `a: [${Array.from({ length: 6000 }, (_, i) => `{b: ${i}}`).join(',')}] # x\n`
    const deep = `${Array.from({ length: 60 }, (_, i) => `${' '.repeat(i)}a: # x\n`).join('')}${' '.repeat(60)}b: 1\n`
    const start = performance.now()
    for (const old of [`${lines}\n`, flow, deep]) expect(keep(old)).toContain('# x')
    expect(performance.now() - start).toBeLessThan(20_000)
  })
})

/** Zufallszahlen, die sich wiederholen lassen (mulberry32). */
function random(seed: number) {
  let state = seed
  return (below: number) => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * below)
  }
}
type Random = ReturnType<typeof random>

const SCALARS = ['x', 'a # b', '# c', 'x\ny\n', '\n# z\n\n', 'a: b', '- a', '', ' ', 7, true, null, 'x\n\n\n']
function valueOf(pick: Random, depth: number): unknown {
  const kind = depth > 2 ? 0 : pick(4)
  // Jeder Eintrag einer Liste ist verschieden, damit die Gegenprobe ihn am Inhalt erkennt.
  if (kind === 1)
    return Array.from({ length: pick(4) }, (_, i) =>
      pick(2) ? `e${i}` : { ref: `r${i}`, v: valueOf(pick, depth + 1) }
    )
  if (kind === 2) return fieldsOf(pick, depth + 1)
  return SCALARS[pick(SCALARS.length)]
}
const fieldsOf = (pick: Random, depth = 0): Data =>
  Object.fromEntries(Array.from({ length: pick(5) }, (_, i) => [`f${i}`, valueOf(pick, depth)]))

const shuffled = <T>(pick: Random, list: readonly T[]): T[] =>
  list
    .map((item) => [pick(1000), item] as const)
    .sort(([a], [b]) => a - b)
    .map(([, item]) => item)

/** Dieselben Daten nach einem Schritt: manches fehlt, manches ist neu, steht anders oder hat einen anderen Wert. */
function changed(pick: Random, value: unknown): unknown {
  if (Array.isArray(value)) {
    const left = value.filter(() => pick(4)).map((item) => (typeof item === 'string' ? item : changed(pick, item)))
    return shuffled(pick, pick(2) ? [...left, 'neu'] : left)
  }
  if (typeof value !== 'object' || value === null) return pick(3) ? value : SCALARS[pick(SCALARS.length)]
  const { ref, ...fields } = value as Data
  const left = Object.entries(fields).flatMap(([key, field]) => (pick(5) ? [[key, changed(pick, field)] as const] : []))
  return {
    ...(ref !== undefined && { ref }),
    ...Object.fromEntries(pick(2) ? [...left, ['neu', 1]] : shuffled(pick, left))
  }
}

describe('keepYamlComments mit Zufallsfällen', () => {
  const cases = Number(process.env['MINIMAP_ZUFALL'] ?? 300)

  it('lässt jeden Kommentar bei seinem Eintrag, solange es ihn gibt, und ändert keinen Wert', () => {
    for (let seed = 1; seed <= cases; seed++) {
      const pick = random(seed)
      const before = { erstes: 1, ...fieldsOf(pick) }
      const after = { ...(changed(pick, before) as Data), letztes: 1 }
      const old = withComments(text(before))
      const now = keep(old, after)
      expect(dataOf(now!), `Fall ${seed}`).toEqual(dataOf(text(after)))
      const there = new Set(['', ...pathsIn(text(after))])
      const pathOf = (comment: string) => /@\S+ ?(.*)$/.exec(comment)![1]!
      const expected = commentPlaces(old).map(({ comment }) => comment)
      const found = commentPlaces(now!)
      expect(found.map(({ comment }) => comment).sort(), `Fall ${seed}`).toEqual(
        expected.filter((comment) => there.has(pathOf(comment))).sort()
      )
      expect(
        found.filter(({ comment, place }) => pathOf(comment) !== pathOf(place).trim()),
        `Fall ${seed}`
      ).toEqual([])
      expect(keep(now!, after), `Fall ${seed}`).toBe(now)
    }
  })

  it('verliert und vermehrt auch Kommentare an beliebiger Stelle nicht', () => {
    let tried = 0
    for (let seed = 1; seed <= cases; seed++) {
      const pick = random(seed)
      const data = { erstes: 1, ...fieldsOf(pick) }
      const plain = [
        text(data),
        stringify(data, { lineWidth: 20, collectionStyle: 'flow' }),
        stringify(data, { indentSeq: false, indent: 4 })
      ]
      const lines = plain[pick(3)]!.split('\n')
      for (let i = 0; i < 4; i++) {
        const at = pick(lines.length)
        if (pick(2)) lines.splice(at, 0, `${' '.repeat(pick(9))}# k${i}`)
        else lines[at] += `  # k${i}`
      }
      const old = `${lines.join('\n').trimEnd()}\n`
      const head = read(old)
      if (!head || head.faulty || head.lossy) continue
      const count = (yaml: string) => keepCount(yaml)
      tried++
      const once = keep(old)
      expect(once, old).toBeDefined()
      expect(dataOf(once!), old).toEqual(dataOf(text(head.data)))
      expect(count(once!), old).toBe(count(old))
      expect(keep(once!), old).toBe(once)
    }
    expect(tried).toBeGreaterThan(cases / 4)
  })

  /** Kommentare, die keiner Zeichenkette angehören: alle `# k`, die nicht in den Daten stehen. */
  function keepCount(yaml: string): number {
    const all = (one: string) => one.match(/# k\d/g)?.length ?? 0
    return all(yaml) - all(JSON.stringify(dataOf(yaml)))
  }
})

describe('Zahlenschreibweisen einer PR-Akte', () => {
  it('hält Zahlenschlüssel, Zahlenwerte und Kommentare an ihrem Platz', () => {
    const old = '1: 0042 # beim Schlüssel\na: 0x2A # beim Feld\nb: 1.10\n'
    const next = text(dataOf(old))
    const result = keepYamlComments({ old, next, read, preserveNumbers: true })
    expect(result).toBe(old)
    expect(dataOf(result!)).toEqual({ '1': 42, a: 42, b: 1.1 })
  })

  it('lehnt einen neuen Platz für einen Zahlenschlüssel ab', () => {
    const old = 'a: Eins\n1: 0042 # beim Schlüssel\nb: Zwei\n'
    expect(keepYamlComments({ old, next: text(dataOf(old)), read, preserveNumbers: true })).toBeUndefined()
  })
})

it('nennt den verschobenen Zahlenschlüssel unter einem frei benannten verschachtelten Feld', () => {
  const old = 'Arbeitsfeld frei_innen:\n  vor: Wert\n  "1.10": bleibt\n'
  const next = 'Arbeitsfeld frei_innen:\n  "1.10": bleibt\n'
  const fields: string[] = []
  expect(
    keepYamlComments({ old, next, read, preserveNumbers: true, movedNumberKey: (field) => fields.push(field) })
  ).toBeUndefined()
  expect(fields).toEqual(['Arbeitsfeld frei_innen.1.10'])
})

it.each(['!!str 42', '! 42', '!<tag:yaml.org,2002:str> 42', '? |-\n  42\n'])(
  'zitiert den Textschlüssel %s beim Übertragen der Schreibweise',
  (key) => {
    const old = `${key}: 0042 # Zahl\n`
    const next = text(dataOf(old))
    expect(keepYamlComments({ old, next, read, preserveNumbers: true })).toBe('"42": 0042 # Zahl\n')
  }
)

it('weist bei gleichem gelesenen Wert einen beschädigten Zielkopf zurück', () => {
  const old = 'x: 0012\n'
  const next = 'x: 12\nx: 12\n'
  expect(dataOf(next)).toEqual(dataOf(old))
  expect(keepYamlComments({ old, next, read, preserveNumbers: true })).toBeUndefined()
})

it('erhält lesbare Maskierungen und kürzt nur die ungeeignete Schreibform eines Zahlenschlüssels', () => {
  const old = 'eigen:\n  "\\x3042": 1.10 # oben\n  ? "00\\\n    42"\n  : 0012 # unten\n'
  const next = text(dataOf(old))
  const result = keepYamlComments({ old, next, read, preserveNumbers: true })
  expect(result).toBe('eigen:\n  "\\x3042": 1.10 # oben\n  "0042": 0012 # unten\n')
})
