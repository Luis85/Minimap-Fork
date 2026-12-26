import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { parse, stringify } from 'yaml'
import { splitHead } from '@src/shared/frontmatter'
import { removeField, setField } from '@src/shared/workflow/head'
import { readTicket } from '@src/shared/workflow/markdown'
import { entryPath } from '@src/shared/brands'

/**
 * Köpfe aus zufälligen Feldern in allen Schreibweisen von YAML (workflow-board/92): Setzen und Entfernen ändert genau
 * ein Feld, oder die Datei bleibt. Fester `seed`: Jeder Lauf prüft dieselben Fälle.
 */
const params = { seed: 92, numRuns: 250 }

const keys = ['stage', 'status', 'title', 'epic', 'x', 'lange_liste'] as const
const word = fc.constantFrom(
  'a',
  'ready',
  'b # c',
  'x: y',
  "it's",
  '"q"',
  '- z',
  'true',
  '7',
  '1.10',
  '',
  ' l',
  'ä€',
  '{b}',
  '#'
)
const words = fc.array(word, { minLength: 1, maxLength: 5 })
const value = fc.oneof(
  words.map((list) => list.join(' ')),
  words.map((list) => list.join('\n')),
  words,
  words.map((list) => ({ innen: list, n: 1 }))
)
type Style = 'PLAIN' | 'QUOTE_DOUBLE' | 'QUOTE_SINGLE' | 'BLOCK_LITERAL' | 'BLOCK_FOLDED'
const style = fc.constantFrom<Style>('PLAIN', 'QUOTE_DOUBLE', 'QUOTE_SINGLE', 'BLOCK_LITERAL', 'BLOCK_FOLDED')
const between = fc.constantFrom('', '', '# Kommentar\n', '\n', '\n# K: [\n\n')

type Entry = typeof entry extends fc.Arbitrary<infer T> ? T : never
const entry = fc.record({
  key: fc.constantFrom(...keys),
  value,
  style,
  flow: fc.boolean(),
  width: fc.constantFrom(0, 20),
  before: between,
  quotedKey: fc.boolean()
})
const written = ({ key, value: data, style: type, flow, width, before, quotedKey }: Entry): string => {
  const text = stringify(
    { [key]: data },
    { defaultStringType: type, defaultKeyType: 'PLAIN', collectionStyle: flow ? 'flow' : 'block', lineWidth: width }
  )
  // `collectionStyle: flow` setzt auch den Kopf in Klammern; hier steht das Feld allein.
  const line = flow ? text.replace(/^\{\s*/, '').replace(/\s*\}\n$/, '\n') : text
  return before + (quotedKey ? line.replace(/^\w+/, (name) => `"${name}"`) : line)
}

const block = fc
  .tuple(fc.uniqueArray(entry, { selector: ({ key }) => key, maxLength: 5 }), fc.constantFrom('', '  '), between)
  .map(([entries, indent, end]) => (entries.map(written).join('') + end).replace(/^(?!$)/gm, indent).replace(/\n$/, ''))
const braced = fc
  .tuple(
    fc.dictionary(fc.constantFrom(...keys), value, { minKeys: 1 }),
    style,
    fc.constantFrom(0, 20, 60),
    fc.boolean()
  )
  .map(([data, type, width, json]) =>
    json
      ? JSON.stringify(data, null, width && 2)
      : stringify(data, { defaultStringType: type, defaultKeyType: 'PLAIN', collectionStyle: 'flow', lineWidth: width })
  )
  .map((text) => text.trimEnd())

const dataOf = (text: string): Record<string, unknown> | undefined => {
  try {
    return parse(`${splitHead(text)?.yaml ?? ''}\n`) ?? {}
  } catch {
    return undefined
  }
}
const heads = fc
  .tuple(fc.oneof({ weight: 3, arbitrary: block }, braced), fc.constantFrom('\n', '\r\n'))
  .map(([head, eol]) => `---\n${head}\n---\n\n# T\n`.replaceAll('\n', eol))
  // Nur Köpfe, die YAML ganz liest; die übrigen prüft `markdown.property.test.ts`.
  .filter((text) => dataOf(text) !== undefined)

/** Wie viele Zeilen am Anfang und am Ende gleich blieben. */
const sameLines = (a: string[], b: string[]): number => {
  const until = a.findIndex((line, at) => line !== b[at])
  return until < 0 ? a.length : until
}

describe('Felder in zufälligen Köpfen', () => {
  it('ändert genau das gemeinte Feld; Zeilen davor und danach bleiben', async () => {
    let refused = 0
    await fc.assert(
      fc.property(heads, fc.constantFrom(...keys), fc.oneof(word, fc.array(word)), (text, key, next) => {
        const before = dataOf(text)!
        const set = setField(text, key, next)
        const removed = removeField(text, key)
        if (typeof set !== 'string' || typeof removed !== 'string') return void refused++
        expect(dataOf(set)).toEqual({ ...before, [key]: next })
        const { [key]: _gone, ...rest } = before
        expect(dataOf(removed)).toEqual(rest)
        if (!(key in before)) expect(removed).toBe(text)
        expect(set.endsWith('\n# T\r\n') || set.endsWith('\n# T\n')).toBe(true)
        expect(/(?<!\r)\n/.test(set)).toBe(!text.includes('\r'))
        // Entfernen nimmt nur Zeilen weg: Was davor und dahinter steht, ergibt zusammen den neuen Text.
        if (Object.keys(rest).length === 0 || /^---\r?\n\s*\{/.test(text)) return
        const [old, now] = [text.split('\n'), removed.split('\n')]
        const top = sameLines(now, old)
        const bottom = sameLines(now.toReversed(), old.toReversed())
        expect(top + bottom).toBeGreaterThanOrEqual(now.length)
      }),
      params
    )
    // Abgelehnt wird nur, was sich nicht sicher ändern lässt; die Schreibweisen oben gehen fast alle.
    expect(refused).toBeLessThan(params.numRuns / 20)
  }, 30_000)

  it('liest die Felder, die Minimap schreibt, wie ein YAML-Leser', async () => {
    await fc.assert(
      fc.property(heads, (text) => {
        const { status, stage } = dataOf(text)!
        const ticket = readTicket(entryPath('a/issues/01-t.md'), text, 'h')!
        for (const [shown, data] of [
          [ticket.statusText, status],
          [ticket.stage, stage]
        ]) {
          if (typeof data === 'string') expect(String(shown).trim()).toBe(data.trim())
        }
      }),
      params
    )
  })
})

describe('Große Köpfe', () => {
  it.each([
    ['Leerzeichen vor #', `a: x${' '.repeat(200_000)}# K`],
    ['Leerzeichen am Ende', `a: x${' '.repeat(200_000)}`],
    ['ein langer Name', `${'a '.repeat(100_000)}`],
    ['eine lange Liste ohne Ende', `a: [${'b, '.repeat(100_000)}`],
    ['ein langer Text ohne Ende', `a: "${'\\\\'.repeat(100_000)}`],
    ['ein langer Eintrag', `a:\n  - ${'b '.repeat(100_000)}: c`],
    ['viele Felder', Array.from({ length: 20_000 }, (_, at) => `f${at}: x`).join('\n')]
  ])('linear: %s', (_name, head) => {
    const from = performance.now()
    setField(`---\n${head}\n---\n`, 'stage', 'x')
    expect(performance.now() - from).toBeLessThan(1000)
  })
})
