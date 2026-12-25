import { describe, expect, it } from 'vitest'
import { newEnvironmentText, withFields } from '@src/shared/environment-file/edit'
import { EMPTY_FIELDS } from '@src/shared/environment-file/model'
import { fieldsValid, readEnvironmentText } from '@src/shared/environment-file/read'
import { costlyValues, expectQuick } from '@tests/unit/shared/costly-yaml.testutil'

const FILE = `---
# Wer liest: Minimap
version: 1
name: Nordlicht
team: kern # eigener Schlüssel
docs:
  product: PRODUCT.md
  wiki: docs/wiki
setup:
  - npm install
---

# Umgebung

Text, der bleibt.
`

describe('readEnvironmentText', () => {
  it('liest die Felder und übergeht unbekannte Schlüssel', () => {
    const read = readEnvironmentText(FILE)
    expect(read).toMatchObject({
      kind: 'ok',
      fields: {
        name: 'Nordlicht',
        docs: { product: 'PRODUCT.md' },
        backlog: null,
        whiteboards: null,
        setup: ['npm install']
      },
      invalid: []
    })
  })

  it('ein ungültiges Feld gilt als nicht gesetzt, die übrigen bleiben', () => {
    const read = readEnvironmentText('---\nname: [1, 2]\nbacklog: ../draußen\nsetup:\n  - npm ci\n---\n')
    expect(read).toMatchObject({ kind: 'ok', fields: { name: null, backlog: null, setup: ['npm ci'] } })
    expect(read.kind === 'ok' && read.invalid).toEqual(['name', 'backlog'])
  })

  it('der Speicherort der Whiteboards bleibt im Ordner und trägt Namen, die Windows kennt', () => {
    const read = readEnvironmentText('---\nwhiteboards: docs/Skizzen\n---\n')
    expect(read).toMatchObject({ kind: 'ok', fields: { whiteboards: 'docs/Skizzen' }, invalid: [] })
    for (const whiteboards of ['/etc', 'C:/x', '../x', 'a/../../b', '\\\\server\\share', 'a//b', 'con', 'a:b']) {
      const read = readEnvironmentText(`---\nwhiteboards: '${whiteboards}'\n---\n`)
      expect(read).toMatchObject({ kind: 'ok', fields: { whiteboards: null }, invalid: ['whiteboards'] })
    }
  })

  it('absolute Pfade und Pfade nach oben taugen nicht', () => {
    for (const backlog of ['/etc', 'C:/x', 'a/../../b', '\\\\server\\share']) {
      const read = readEnvironmentText(`---\nbacklog: '${backlog}'\n---\n`)
      expect(read.kind === 'ok' && read.invalid).toEqual(['backlog'])
    }
  })

  it('ohne Frontmatter, unlesbar, mit Alias oder anderer Fassung: ein Problem', () => {
    expect(readEnvironmentText('# Nur Text\n')).toEqual({ kind: 'problem', problem: 'no-head' })
    expect(readEnvironmentText('---\nname: [\n---\n')).toEqual({ kind: 'problem', problem: 'unreadable' })
    expect(readEnvironmentText('---\na: &x 1\nname: *x\n---\n')).toEqual({ kind: 'problem', problem: 'unreadable' })
    expect(readEnvironmentText('---\nversion: 2\n---\n')).toEqual({ kind: 'problem', problem: 'version' })
    expect(readEnvironmentText(`---\nname: ${'x'.repeat(40_000)}\n---\n`)).toEqual({
      kind: 'problem',
      problem: 'too-large'
    })
  })

  it('leere Frontmatter ist gültig', () => {
    expect(readEnvironmentText('---\n---\n')).toMatchObject({ kind: 'ok', fields: EMPTY_FIELDS, invalid: [] })
  })
})

describe('withFields', () => {
  const read = readEnvironmentText(FILE)
  const fields = read.kind === 'ok' ? read.fields : EMPTY_FIELDS

  it('gleiche Felder lassen den Text, wie er ist', () => {
    expect(withFields(FILE, fields)).toBe(FILE)
  })

  it('ändert nur die Felder; Kommentare, fremde Schlüssel und Text bleiben', () => {
    const next = withFields(FILE, {
      ...fields,
      name: 'Polarlicht',
      backlog: '.scratch',
      docs: { glossary: 'GLOSSARY.md' }
    })
    expect(next).toBe(`---
# Wer liest: Minimap
version: 1
name: Polarlicht
team: kern # eigener Schlüssel
docs:
  wiki: docs/wiki
  glossary: GLOSSARY.md
setup:
  - npm install
backlog: .scratch
---

# Umgebung

Text, der bleibt.
`)
  })

  it('leere Felder fallen weg', () => {
    const next = withFields('---\nname: A\nsetup:\n  - x\n---\nText\n', EMPTY_FIELDS)
    expect(next).toBe('---\nversion: 1\n---\nText\n')
  })

  it('BOM und CRLF bleiben', () => {
    const source = '\uFEFF---\r\nname: A\r\n---\r\nText\r\n'
    expect(withFields(source, { ...EMPTY_FIELDS, name: 'B' })).toBe(
      '\uFEFF---\r\nname: B\r\nversion: 1\r\n---\r\nText\r\n'
    )
  })

  it('ändert einen Blocktext vor einer Zeile aus Leerzeichen (reliability/17, K2)', () => {
    const source = (name: string): string => `---\nversion: 1\nname: |-\n${name}\n   \nx: 1\n---\n`
    expect(withFields(source('    Alt'), { ...EMPTY_FIELDS, name: 'Neu' })).toBe(source('   Neu'))
  })

  it('ohne lesbare Frontmatter schreibt es nicht', () => {
    expect(withFields('# Text\n', EMPTY_FIELDS)).toBeUndefined()
    expect(withFields('---\nname: [\n---\n', EMPTY_FIELDS)).toBeUndefined()
    expect(withFields('---\n- a\n---\n', EMPTY_FIELDS)).toBeUndefined()
  })

  // Das ganze Dokument neu zu schreiben kostete 5 bis 12 Sekunden und wurde danach verworfen.
  it.each(costlyValues(30_000))(
    'schreibt neben Fremdem, ohne es neu zu schreiben (KIT-15): %s',
    async (_, value) => {
      const source = `---\nversion: 1\nname: A\nx: ${value}\n---\n`
      const wanted = source.replace('name: A', 'name: B')
      // Nicht den ganzen Text vergleichen: Die Meldung wäre lang.
      await expectQuick(
        () => expect(readEnvironmentText(source)).toMatchObject({ kind: 'ok' }),
        () => expect(withFields(source, { ...EMPTY_FIELDS, name: 'B' }) === wanted).toBe(true)
      )
    },
    120_000
  )

  it('schreibt keinen Kopf, der über die Grenze wächst (KIT-15)', () => {
    const source = (length: number): string => `---\nversion: 1\nx: ${'a'.repeat(length)}\n---\n`
    const full = 32 * 1024 - 'version: 1\nx: '.length - '\nname: B'.length
    expect(withFields(source(full), { ...EMPTY_FIELDS, name: 'B' })).toContain('name: B')
    expect(withFields(source(full + 1), { ...EMPTY_FIELDS, name: 'B' })).toBeUndefined()
  })

  it('eine neue Datei liest sich wieder als dieselben Felder', () => {
    const wanted = {
      name: 'Nordlicht',
      docs: { product: 'PRODUCT.md' },
      backlog: '.scratch',
      whiteboards: null,
      setup: ['npm install']
    }
    const text = newEnvironmentText(wanted, 'Nordlicht')
    expect(readEnvironmentText(text)).toMatchObject({ kind: 'ok', fields: wanted, invalid: [] })
    expect(text).toContain('# Nordlicht\n')
  })
})

describe('withFields bei ungültigen Feldern', () => {
  it('ein leeres oder einfaches docs weicht gesetzten Pfaden, statt zu werfen', () => {
    for (const docs of ['docs:\n', 'docs: wiki\n']) {
      const source = '---\nversion: 1\n' + docs + '---\n'
      const fields = { ...EMPTY_FIELDS, docs: { product: 'PRODUCT.md' } }
      expect(withFields(source, fields)).toBe('---\nversion: 1\ndocs:\n  product: PRODUCT.md\n---\n')
    }
  })

  it('Felder in keep bleiben, wie sie stehen', () => {
    const source = '---\nversion: 1\nname: /absolut\ndocs: wiki\n---\n'
    expect(withFields(source, { ...EMPTY_FIELDS, backlog: '.scratch' }, ['name', 'docs'])).toBe(
      '---\nversion: 1\nname: /absolut\ndocs: wiki\nbacklog: .scratch\n---\n'
    )
  })

  it('eine Frontmatter nur mit Kommentaren ist leer und gültig', () => {
    expect(readEnvironmentText('---\n# nur ein Kommentar\n---\n')).toMatchObject({ kind: 'ok', invalid: [] })
  })
})

describe('fieldsValid', () => {
  it('prüft mit denselben Schemas wie das Lesen', () => {
    expect(fieldsValid({ ...EMPTY_FIELDS, name: 'A', backlog: '.scratch' })).toBe(true)
    expect(fieldsValid({ ...EMPTY_FIELDS, backlog: '../x' })).toBe(false)
    expect(fieldsValid({ ...EMPTY_FIELDS, whiteboards: 'docs/whiteboards' })).toBe(true)
    expect(fieldsValid({ ...EMPTY_FIELDS, whiteboards: '../x' })).toBe(false)
    expect(fieldsValid({ ...EMPTY_FIELDS, name: ' ' })).toBe(false)
    expect(fieldsValid({ ...EMPTY_FIELDS, setup: Array.from({ length: 31 }, () => 'x') })).toBe(false)
  })

  it('ohne Angabe bleibt der Speicherort in der Datei, `null` entfernt ihn', () => {
    const source = '---\nversion: 1\nwhiteboards: docs/Skizzen\n---\n'
    const { whiteboards: _none, ...others } = EMPTY_FIELDS
    expect(withFields(source, others)).toBe(source)
    expect(withFields(source, EMPTY_FIELDS)).toBe('---\nversion: 1\n---\n')
  })

  // Das Dokument erhält solche Schlüssel und Zahlen; abgelehnt wird nur, was verloren ginge (M2-32).
  it('schreibt neben Schlüsseln, die als Daten anders heißen, und lässt sie stehen', () => {
    for (const key of ['1.10', 'null', '007', 'True', '~', '0x1F']) {
      const source = `---\nversion: 1\nname: A\n${key}: eigen\nn: 12345678901234567890\ndocs:\n  ${key}: x\n---\n`
      const written = withFields(source, { ...EMPTY_FIELDS, name: 'B', docs: { product: 'P.md' } })
      expect(written).toBe(source.replace('name: A', 'name: B').replace(': x\n', ': x\n  product: P.md\n'))
    }
  })

  // `yaml` übergeht `- weg` hier ohne Fehler; beim Schreiben ginge es verloren (KIT-27).
  it('schreibt nicht, wenn der Leser einen Teil des Kopfs übergeht', () => {
    expect(withFields('---\n? eigen\n- weg\n---\n', { ...EMPTY_FIELDS, name: 'Neu' })).toBeUndefined()
    for (const lost of ['? eigen\n- *weg', '? eigen\n- !weg', '? eigen\n- &weg', '? "eigen" !weg'])
      expect(withFields(`---\n${lost}\n---\n`, { ...EMPTY_FIELDS, name: 'Neu' })).toBeUndefined()
  })
})
