import { describe, expect, it } from 'vitest'
import { splitHead } from '@src/shared/frontmatter'
import { readYamlHead } from '@src/shared/yaml-head'
import { canRewriteYaml, patchYamlHead } from '@src/shared/yaml-write'

const patch = (yaml: string, change: Record<string, unknown>, options = {}): string | undefined => {
  const source = `---\n${yaml}\n---\nText\n`
  const head = readYamlHead(yaml)!
  const written = patchYamlHead(source, head, { ...(head.data as object), ...change }, options)
  return written === undefined ? undefined : splitHead(written)!.yaml
}

describe('patchYamlHead', () => {
  it('ersetzt nur den Wert; Anführungszeichen, Kommentare und Fremdes bleiben, wie sie stehen', () => {
    const yaml = '# vor\ntitle: "Alt"   # hier\nfremd: [a,b]  \nliste:\n- x\n\nrest: 1 # Ende\n# nach'
    expect(patch(yaml, { title: 'Neu' })).toBe(yaml.replace('Alt', 'Neu'))
    expect(patch(yaml, { neu: 'x' })).toBe(yaml.replace('# Ende', '# Ende\nneu: x'))
    expect(patch(yaml, {})).toBe(yaml)
  })

  it('setzt leere Werte, ersetzt Listen und entfernt Schlüssel', () => {
    const yaml = 'a: # leer\nb:\n  - 1\n  - 2\n\nc: 3'
    expect(patch(yaml, { a: 'x' })).toBe(yaml.replace('a:', 'a: x'))
    expect(patch(yaml, { b: ['y'] })).toBe('a: # leer\nb:\n  - y\n\nc: 3')
    expect(patch(yaml, { b: undefined, c: undefined, d: 4 })).toBe('a: # leer\n\nd: 4')
  })

  it('ändert in einem Abschnitt nur den Eintrag, mit seiner Einrückung', () => {
    const yaml = 'docs:\n    a: 1 # eins\n    b: 2\nz: 1'
    expect(patch(yaml, { docs: { a: 1, b: 3, c: ['x'] } })).toBe(
      'docs:\n    a: 1 # eins\n    b: 3\n    c:\n      - x\nz: 1'
    )
    expect(patch(yaml, { docs: { b: 2 } })).toBe('docs:\n    b: 2\nz: 1')
  })

  it('ändert auch einen Abschnitt in geschweiften Klammern', () => {
    expect(patch('{a: 1, b: [x,y]}', { a: 2, c: 'p, q' })).toBe('{a: 2, b: [x,y], c: "p, q"}')
    expect(patch('{a: 1, b: 2}', { b: undefined, c: 3 })).toBe('{a: 1, c: 3}')
  })

  // `yaml` übergeht `- weg` und `!weg` ohne Meldung; nur wo die Änderung darüber geht, ginge es verloren (M2-32).
  it.each([
    ['a: 1\nb:\n  ? x\n  - weg', { a: 2 }, 'a: 2\nb:\n  ? x\n  - weg'],
    ['a: 1\nb:\n  ? x\n  - weg', { b: 2 }, undefined],
    ['a: 1\nb:\n  ? x\n  - weg', { b: undefined }, undefined],
    ['a: 1\nb: [{? "x" !weg}]', { b: [] }, undefined],
    ['a: 1\nb: [{? "x" !weg}]', { c: 1 }, 'a: 1\nb: [{? "x" !weg}]\nc: 1']
  ])('lehnt nur ab, was dabei verloren ginge: %j mit %j', (yaml, change, expected) => {
    expect(patch(yaml, change)).toBe(expected)
  })

  it('ändert neben Schlüsseln, die als Daten anders heißen', () => {
    const yaml = '1.10: a\nnull: b\n007: c\nTrue: d\nn: 12345678901234567890\na: 1'
    expect(patch(yaml, { a: 2, neu: 'x' })).toBe(`${yaml.slice(0, -1)}2\nneu: x`)
  })

  it('ändert auch einen Schlüssel mit ? und neben einem Anker am ersten', () => {
    expect(patch('? a\n: 1\n? b\nc: 1', { a: 2, b: 3, d: 4 })).toBe('? a\n: 2\nb: 3\nc: 1\nd: 4')
    expect(patch('&x a: 1', { b: 2 })).toBe('&x a: 1\nb: 2')
    expect(patch('? a\n: 1', { b: 2 })).toBe('? a\n: 1\nb: 2')
  })

  it('schreibt nichts, was sich danach nicht genau so liest', () => {
    // Das Tag bleibt stehen und macht aus der Zahl wieder Text.
    expect(patch('a: !!str x', { a: 3 })).toBeUndefined()
    expect(patch('a: 1', { a: 'x'.repeat(50) }, { maxLength: 40 })).toBeUndefined()
  })
})

describe('canRewriteYaml', () => {
  it('nimmt gewöhnliche Daten und lehnt tiefe oder beim Einrücken zu lange ab, ohne zu werfen', () => {
    const nested = (depth: number, value: unknown): unknown =>
      Array.from({ length: depth }).reduce<unknown>((inner) => ({ a: inner }), value)
    expect(canRewriteYaml({ a: 1, b: ['x', null, { c: 'x\ny' }] })).toBe(true)
    expect(canRewriteYaml(nested(60, 'x'))).toBe(true)
    expect(canRewriteYaml(nested(20_000, 'x'))).toBe(false)
    expect(
      canRewriteYaml(
        nested(
          60,
          Array.from({ length: 1000 }, () => 1)
        )
      )
    ).toBe(false)
    expect(canRewriteYaml(nested(60, 'x\n'.repeat(1000)))).toBe(false)
  })
})
