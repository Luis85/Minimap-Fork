import { describe, expect, it } from 'vitest'
import { readDesignText, renameDesignText } from '@src/main/studio/design-system-text'
import { importDesignSystem } from '@src/main/studio/design-systems-create'
import { absolutePath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'
import { costlyValues, expectQuick } from '@tests/unit/shared/costly-yaml.testutil'

const design = [
  '---',
  '# Marke des Kundenportals',
  'name: Kundenportal # wie im Handbuch',
  'colors:',
  '  brand: "#0b5fff"   # Hauptfarbe',
  'extra: [a, b]',
  '---',
  '',
  '# Leitlinien',
  '',
  'Ruhig und klar.',
  ''
].join('\n')

describe('Name im Frontmatter umschreiben (design-systems/06, D8, D29)', () => {
  it('ändert nur den Wert von name; Kommentare, andere Schlüssel und Text bleiben Zeichen für Zeichen', () => {
    const renamed = renameDesignText(design, 'Kundenportal (Kopie)')
    expect(renamed).toEqual({ text: design.replace('name: Kundenportal #', 'name: Kundenportal (Kopie) #') })
  })

  it('setzt einen Namen mit Sonderzeichen in Anführungszeichen, lesbar als derselbe Name', () => {
    const renamed = renameDesignText(design, 'Marke: "neu" #1')
    if ('reason' in renamed) throw new Error(renamed.reason)
    const read = readDesignText(renamed.text)
    expect('reason' in read ? undefined : read.tokens.name).toBe('Marke: "neu" #1')
    expect(renamed.text).toContain('# Marke des Kundenportals')
    expect(renamed.text).toContain('  brand: "#0b5fff"   # Hauptfarbe')
  })

  it('ergänzt einen fehlenden Namen über das Dokument und lässt Kommentare stehen, auch mit CRLF', () => {
    const crlf = '---\r\n# Tokens\r\ncolors:\r\n  brand: "#fff" # hell\r\n---\r\nText\r\n'
    const renamed = renameDesignText(crlf, 'Neu')
    if ('reason' in renamed) throw new Error(renamed.reason)
    expect(renamed.text).toBe('---\r\n# Tokens\r\ncolors:\r\n  brand: "#fff" # hell\r\nname: Neu\r\n---\r\nText\r\n')
  })

  it('ersetzt einen Namen, der kein einfacher Wert ist', () => {
    const renamed = renameDesignText('---\nname:\n  de: Marke\ncolors:\n  a: "#000"\n---\n', 'Marke')
    if ('reason' in renamed) throw new Error(renamed.reason)
    expect(readDesignText(renamed.text)).toMatchObject({ tokens: { name: 'Marke', colors: { a: '#000' } } })
  })

  it('liest eine importierte DESIGN.md mit großem Kopf unter dem neuen Namen', () => {
    const colors = Array.from({ length: 4000 }, (_, index) => `  farbe-${index}: "#0b5fff"`).join('\n')
    const renamed = renameDesignText(`---\nname: Marke\ncolors:\n${colors}\n---\nText\n`, 'Kopie')
    if ('reason' in renamed) throw new Error(renamed.reason)
    expect(renamed.text.length).toBeGreaterThan(65_536)
    expect(readDesignText(renamed.text)).toMatchObject({ tokens: { name: 'Kopie' } })
  })

  it.each([
    ['mit Namen', 'name: Marke\n'],
    ['ohne Namen', 'version: 1\n']
  ])('lehnt einen zu tief verschachtelten Kopf ab, statt zu werfen: %s', (_, first) => {
    for (const nested of ['['.repeat(20_000) + ']'.repeat(20_000), '{'.repeat(20_000) + '}'.repeat(20_000)]) {
      const text = `---\n${first}x: ${nested}\n---\nText\n`
      expect(renameDesignText(text, 'Kopie')).toEqual({ reason: 'invalid-format' })
    }
  })

  // Das Schreiben braucht je Ebene mehr Stapel als das Lesen: Ein Kopf dazwischen liest sich, schreibt sich aber nicht.
  it('wirft bei keiner Tiefe, wenn der Name fehlt', () => {
    const depths = Array.from({ length: 60 }, (_, index) => 50 * (index + 1))
    const results = depths.map((depth) =>
      renameDesignText(`---\nx: ${'{a: '.repeat(depth)}${'}'.repeat(depth)}\n---\n`, 'Kopie')
    )
    expect(results.at(0)).toHaveProperty('text')
    expect(results.at(-1)).toEqual({ reason: 'invalid-format' })
  }, 30_000)

  // Das ganze Dokument neu zu schreiben wuchs quadratisch: aus 64.000 Zeichen wurden 76 Millionen, in 14 Sekunden.
  it.each(costlyValues(120_000))(
    'ergänzt den Namen neben Fremdem, ohne es neu zu schreiben (KIT-15): %s',
    async (_, value) => {
      const text = `---\nx: ${value}\n---\nText\n`
      const wanted = `---\nx: ${value}\nname: Kopie\n---\nText\n`
      // Nicht den ganzen Text vergleichen: Die Meldung wäre lang.
      await expectQuick(
        () => readDesignText(text),
        () => {
          const renamed = renameDesignText(text, 'Kopie')
          expect('text' in renamed && renamed.text === wanted).toBe(true)
        }
      )
    },
    120_000
  )

  // Die Grenze des Lesens zählt die ganze Datei, nicht nur den Kopf.
  it('schreibt einen Kopf an der Grenze des Lesens, aber keinen darüber (KIT-15)', () => {
    const rest = (length: number): string => `x: ${'a'.repeat(length)}`
    const full = 512_000 - '---\nx: \nname: Kopie\n---\n'.length
    expect(renameDesignText(`---\n${rest(full)}\n---\n`, 'Kopie')).toHaveProperty('text')
    expect(renameDesignText(`---\n${rest(full + 1)}\n---\n`, 'Kopie')).toEqual({ reason: 'too-large' })
  })

  // Gelesen werden höchstens 512.000 Bytes der ganzen Datei; eine längere gälte danach als zu groß (reliability/17).
  it('schreibt keine Datei, die danach zu groß zum Lesen wäre', async () => {
    const text = (length: number): string => `---\nname: A\n---\n${'ä'.repeat((length - 16) / 2)}`
    const system = {
      id: 'ds-01m9ka00000000000a',
      record: 'pr-01m9ka00000000000a',
      name: 'Kopie',
      createdAt: '2026-12-25T09:00:00.000Z'
    }
    const env = absolutePath('/test')
    for (const [length, saved] of [
      [512_000 - 4, { ok: true }],
      [512_000 - 2, { reason: 'too-large' }]
    ] as const) {
      const files = memoryFiles({})
      expect(await importDesignSystem(files, env, system, text(length))).toEqual(saved)
      const written = [...files.contents()].find(([path]) => path.endsWith('DESIGN.md'))?.[1]
      expect(written?.length).toBe('ok' in saved ? 512_000 : undefined)
    }
  })

  it('setzt einen leeren Namen mit Abstand', () => {
    expect(renameDesignText('---\nname:\na: 1\n---\n', 'Kopie')).toEqual({ text: '---\nname: Kopie\na: 1\n---\n' })
  })

  it('sucht doppelte Schlüssel nicht je Schlüssel in allen vorigen', () => {
    const keys = Array.from({ length: 30_000 }, (_, index) => `s${index}: 1`).join('\n')
    const start = performance.now()
    expect(renameDesignText(`---\nname: Marke\n${keys}\n---\n`, 'Kopie')).toEqual({
      text: `---\nname: Kopie\n${keys}\n---\n`
    })
    expect(performance.now() - start).toBeLessThan(5000)
    expect(renameDesignText('---\nname: A\nname: B\n---\n', 'Kopie')).toEqual({ reason: 'invalid-format' })
  }, 60_000)

  // Per Text ersetzt lief der neue Name mit der Folgezeile zusammen oder brach den Kopf auf (reliability/17, K1).
  it.each([
    ['Blocktext', 'name: |-\n    Alt\ncolors: 1', 'Neu', 'name: |-\n  Neu\ncolors: 1'],
    [
      'gefalteter Text vor einem Kommentar',
      'name: >-\n  Alt\n  B\n# K\ncolors: 1',
      'Neu',
      'name: >-\n  Neu\n# K\ncolors: 1'
    ],
    ['Komma in Klammern', '{name: Alt, colors: 1}', 'a, b', '{name: "a, b", colors: 1}'],
    ['Klammer in Klammern', '{name: Alt, colors: 1}', 'x}', '{name: "x}", colors: 1}'],
    ['Anführungszeichen und Kommentar', 'name: "Alt" # K\ncolors: 1', 'Neu', 'name: "Neu" # K\ncolors: 1']
  ])('ändert nur den Namen: %s', (_, yaml, name, expected) => {
    for (const eol of ['\n', '\r\n']) {
      const text = (head: string): string => `\uFEFF---\n${head}\n---\nx\n`.replaceAll('\n', eol)
      expect(renameDesignText(text(yaml), name)).toEqual({ text: text(expected) })
    }
  })

  it('lehnt ab, was sich danach nicht unter dem neuen Namen läse', () => {
    // Das Tag bliebe stehen und machte aus dem Namen eine Zahl.
    expect(renameDesignText('---\nname: !!int 5\n---\n', '7')).toEqual({ reason: 'invalid-format' })
  })

  it('nennt eine Datei zu groß, wenn erst der neue Name sie über die Grenze bringt', () => {
    const text = (name: string): string => `---\nname: ${name}\nx: ${'a'.repeat(511_970)}\n---\n`
    expect(renameDesignText(text('A'), 'Kopie')).toHaveProperty('text')
    expect(renameDesignText(text('A'), 'K'.repeat(80))).toEqual({ reason: 'too-large' })
  })

  it('lehnt ohne lesbares Frontmatter oder mit Konfliktmarken ab', () => {
    expect(renameDesignText('# Nur Text\n', 'X')).toEqual({ reason: 'invalid-format' })
    expect(renameDesignText('---\n---\nText\n', 'X')).toEqual({ reason: 'invalid-format' })
    expect(renameDesignText('---\nname: [offen\n---\n', 'X')).toEqual({ reason: 'invalid-format' })
    expect(renameDesignText('---\n- a\n---\n', 'X')).toEqual({ reason: 'invalid-format' })
    expect(renameDesignText('<<<<<<< HEAD\n---\nname: A\n---\n=======\n>>>>>>> b\n', 'X')).toEqual({
      reason: 'conflicted'
    })
  })

  it('ergänzt den Namen neben Schlüsseln, die als Daten anders heißen (M2-32)', () => {
    for (const key of ['1.10', 'null', '007', 'True', '~', '0x1F'])
      expect(renameDesignText(`---\n${key}: eigen\nn: 12345678901234567890\n---\n`, 'X')).toEqual({
        text: `---\n${key}: eigen\nn: 12345678901234567890\nname: X\n---\n`
      })
  })

  // `yaml` übergeht `- weg` hier ohne Fehler; aus dem Dokument neu geschrieben ginge es verloren (KIT-27).
  it('schreibt den Kopf nicht neu, wenn der Leser einen Teil davon übergeht', () => {
    expect(renameDesignText('---\n? eigen\n- weg\n---\n', 'X')).toEqual({ reason: 'invalid-format' })
    for (const lost of ['? eigen\n- *weg', '? eigen\n- !weg', '? eigen\n- &weg', '? "eigen" !weg'])
      expect(renameDesignText(`---\n${lost}\n---\n`, 'X')).toEqual({ reason: 'invalid-format' })
    expect(renameDesignText('---\nname: A\n? eigen\n- weg\n---\n', 'X')).toEqual({
      text: '---\nname: X\n? eigen\n- weg\n---\n'
    })
  })
})
