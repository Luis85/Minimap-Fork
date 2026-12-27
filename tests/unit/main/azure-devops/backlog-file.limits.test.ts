/** Eine fremde Datei im Ordner des Backlogs hält den Hauptprozess nicht an, gleich was in ihr steht (azure-devops/20). */
import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { sha256OfText as sha256 } from '@src/main/adapters/node-hash'
import { readBacklogFile } from '@src/main/azure-devops/backlog-file'
import { cpuTime } from '@tests/unit/shared/cpu-time.testutil'
import { itemOf, root, setUp } from './backlog.testutil'

/** So lange darf das Lesen einer Datei rechnen, in Millisekunden. */
const ALLOWED = 500
/** Die Grenzen von Kopf und Datei: `MAX_HEAD` in `backlog-file.ts` und `FILE_BYTES` in `backlog-folder.ts`. */
const HEAD_LENGTH = 8192
const FILE_LENGTH = 16_000_000

/** Was eine Datei braucht, um als eigene zu gelten. */
const ownHead = (id: number): string =>
  `source: azure-devops\norganization: nordlicht\nproject: Nordlicht App\nid: ${id}\nschema_version: 1\n`
const fileOf = (more: string, id = 5): string => `---\n${ownHead(id)}${more}\n---\n\n# Titel\n`
const read = (more: string) => readBacklogFile(fileOf(more), sha256)

/** Die Datei aus den Schritten des Tickets: `levels` Ebenen aus Abschnitt und Liste, jede als Schlüssel der nächsten. */
const nested = (levels: number): string => `x: ${'{['.repeat(levels)}a${']: 1}'.repeat(levels)}`

describe('verschachtelte Schlüssel', () => {
  it('die Datei mit 300 Ebenen ist sofort nicht zuzuordnen', () => {
    let file: unknown = 'nicht gelesen'
    expect(cpuTime(() => (file = read(nested(300))))).toBeLessThan(ALLOWED)
    expect(file).toBeUndefined()
  })

  it('beim Abruf bleibt so eine Datei unverändert liegen, ist genannt und zählt nicht als Work Item', async () => {
    const { service, fetch, put, text, backlog } = await setUp()
    await fetch()
    const foreign = fileOf(nested(300), 1)
    await put(1, foreign)
    service.items = [itemOf(1, { title: 'Anders' }), itemOf(2)]
    expect(await fetch()).toEqual({ value: { incomplete: true, kept: [{ file: '1.md', why: 'foreign' }] } })
    expect(text(1)).toBe(foreign)
    expect(await backlog.state(root)).toMatchObject({ items: 1 })
  })

  it.each([
    ['ein Verweis', 'x: &a 1\ny: *a'],
    ['eine Liste in einer Liste als Schlüssel', '? [[a]]\n: 1'],
    ['mehr als 1.000 Leerzeilen', '\n'.repeat(1001)]
  ])('auch im Kleinen nicht zuzuordnen: %s', (_, more) => {
    expect(read(more)).toBeUndefined()
  })
})

/** `unit`, so oft sie in `length` Zeichen passt. */
const filled = (unit: string, length: number): string => unit.repeat(Math.floor(length / unit.length))
/** Dasselbe mit einer laufenden Nummer, zur Basis 36, damit mehr hineinpassen. */
function counted(unit: (index: string) => string, length: number): string {
  let text = ''
  for (let index = 0; ; index++) {
    const next = text + unit(index.toString(36))
    if (next.length > length) return text
    text = next
  }
}
/** So tief wie möglich ineinander: erst alle `open`, dann alle `close`. */
function wrapped(open: string, close: string, length: number): string {
  const levels = Math.floor((length - 4) / (open.length + close.length))
  return `x: ${open.repeat(levels)}a${close.repeat(levels)}`
}
/** Je Ebene eine Zeile, um eins weiter eingerückt. */
function indented(line: string, length: number): string {
  let text = ''
  for (let level = 0; ; level++) {
    const next = `${text}${' '.repeat(level)}${line}\n`
    if (next.length > length) return text
    text = next
  }
}

/** Je Form ein Kopf aus höchstens `length` Zeichen. Gemessen sind an der Grenze höchstens 60 ms. */
const FORMS: Record<string, (length: number) => string> = {
  'Abschnitte und Listen als Schlüssel': (length) => wrapped('{[', ']: 1}', length),
  'Abschnitte als Schlüssel': (length) => wrapped('{', '}', length),
  'Abschnitte als Werte': (length) => wrapped('{a: ', '}', length),
  'Listen in Klammern': (length) => wrapped('[', ']', length),
  'Listen aus Abschnitten': (length) => wrapped('[{', '}]', length),
  'Schlüssel mit ? in einer Zeile': (length) => filled('? ', length),
  'Schlüssel mit ? aus Listen': (length) => filled('? - ', length),
  'Schlüssel mit ? als Block': (length) => indented('?', length),
  'Listen in einer Zeile': (length) => filled('- ', length),
  'Listen als Block': (length) => indented('-', length),
  'leere Schlüssel in einer Zeile': (length) => filled(': ', length),
  'Schlüssel als Block': (length) => indented('a:', length),
  'offene geschweifte Klammern': (length) => `x: ${filled('{', length - 3)}`,
  'offene eckige Klammern': (length) => `x: ${filled('[', length - 3)}`,
  'offene Klammern im Wechsel': (length) => `x: ${filled('{[', length - 3)}`,
  'schließende geschweifte Klammern': (length) => `x: ${filled('}', length - 3)}`,
  'schließende eckige Klammern': (length) => `x: ${filled(']', length - 3)}`,
  'offenes Anführungszeichen': (length) => `x: "${filled('a', length - 4)}`,
  'viele Schlüssel': (length) => counted((index) => `k${index}:\n`, length),
  'viele Schlüssel in Klammern': (length) => `x: {${counted((index) => `k${index},`, length - 5)}}`,
  'gleiche Schlüssel': (length) => filled('a:\n', length),
  'flache Sammlungen als Schlüssel': (length) => `x: [${filled('{{a}},', length - 5)}]`,
  Leerzeilen: (length) => filled('\n', length),
  'Leerzeilen mit Leerzeichen': (length) => filled(' \n', length),
  Kommentarzeilen: (length) => filled('#\n', length),
  'Leerzeilen nach verschachtelten Listen': (length) => `${filled('- ', length / 2)}a${filled('\n', length / 2 - 1)}`,
  'Kommentare nach Leerzeilen': (length) => `x: |\n  a\n${filled('\n', length / 2 - 9)}${filled(' #\n', length / 2)}`,
  'erlaubte Leerzeilen nach vielen Ebenen': (length) => filled(`${'- '.repeat(300)}a${'\n'.repeat(1000)}`, length),
  'gefalteter Text': (length) => `x: >\n${filled(' a\n\n', length - 5)}`,
  'umbrochener Text': (length) => `x: a\n${filled(' a\n', length - 5)}`,
  'umbrochener Text in Anführungszeichen': (length) => `x: "a\n${filled(' a\n', length - 7)}"`,
  Anker: (length) => counted((index) => `k${index}: &a${index}\n`, length),
  'Anker und flache Schlüssel': (length) => `x: [${filled('&a ,', length / 2 - 5)}${filled('{[]},', length / 2)}]`,
  Aliase: (length) => `x: &a 1\ny: [${filled('*a,', length - 13)}]`,
  'Aliase auf Aliase': (length) =>
    `a: &a0 [1]\n${counted((index) => `b${index}: &a${index} [${`*a${index},`.repeat(9)}]\n`, length - 11)}`,
  'Tags der Listen ohne doppelte Schlüssel': (length) =>
    `x: !!omap [${counted((index) => `k${index}: 1,`, length - 12)}]`,
  'Direktiven und Tags': (length) =>
    `${counted((index) => `%TAG !k${index}! x\n`, length / 2 - 15)}--- #\nx: [${filled('!!str a,', length / 2)}]`,
  Fehler: (length) => filled('a: 1\n  b: 2\n', length)
}

describe('jede Form ist bis zur Grenze des Kopfs schnell gelesen', () => {
  it('die Grenze ist die der Datei', () => {
    const own = ownHead(5)
    const title = (length: number): string => `title: ${'x'.repeat(length - own.length - 'title: '.length)}`
    expect(read(title(HEAD_LENGTH))).toBeDefined()
    expect(read(title(HEAD_LENGTH + 1))).toBeUndefined()
  })

  it.each(Object.entries(FORMS))('%s', (_, form) => {
    const own = ownHead(5)
    const more = form(HEAD_LENGTH - own.length)
    // Nahe an der Grenze und nicht darüber, sonst wäre der Kopf an seiner Länge abgelehnt.
    expect(own.length + more.length).toBeLessThanOrEqual(HEAD_LENGTH)
    expect(own.length + more.length).toBeGreaterThan(HEAD_LENGTH - 200)
    expect(cpuTime(() => read(more))).toBeLessThan(ALLOWED)
  })

  it('auch zufällig gemischte Formen', async () => {
    const length = HEAD_LENGTH - ownHead(5).length
    const forms = fc.array(fc.constantFrom(...Object.keys(FORMS)), { minLength: 2, maxLength: 5 })
    await fc.assert(
      fc.property(forms, fc.constantFrom('', ' ', '\n', '\n  ', ', '), (names, between) => {
        const share = Math.floor(length / names.length) - between.length
        const more = names.map((name) => FORMS[name]!(share)).join(between)
        expect(more.length).toBeLessThanOrEqual(length)
        expect(cpuTime(() => read(more))).toBeLessThan(ALLOWED)
      }),
      { seed: 20, numRuns: 60 }
    )
  })
})

describe('auch der Text unter dem Kopf hält bis zur Grenze der Datei nicht auf', () => {
  const start = fileOf('')
  const rest = FILE_LENGTH - start.length
  it.each([
    ['Umbrüche', start + filled('\n', rest)],
    ['Umbrüche von Windows', start + filled('\r\n', rest)],
    ['kurze Zeilen von Windows', start + filled('a\r\n', rest)],
    ['fast ein Merge-Konflikt', start + filled('<<<<<<<x\n', rest)],
    ['fast eine Prüfsumme', start + filled(`checksum: ${'a'.repeat(64)}x\n`, rest)],
    ['ein Kopf ohne Ende', `---\n${filled(`---${' '.repeat(60)}x\n`, rest)}`],
    ['ein Kopf ohne Ende aus Umbrüchen von Windows', `---\n${filled('\r\n', rest)}`]
  ])('%s', (_, text) => {
    // Das beste von drei Malen: Bei 16 Millionen Zeichen zählt sonst mit, was der Rechner nebenher tut.
    const times = [1, 2, 3].map(() => cpuTime(() => readBacklogFile(text, sha256)))
    expect(Math.min(...times)).toBeLessThan(ALLOWED)
  })

  // Verglichen mit dem Teilen desselben Texts an seinen Umbrüchen, damit die Grenze auf jedem Rechner gilt. Gemessen ist
  // höchstens das 1,3-Fache; mit `replaceAll` in `unixText` war es das 2,7- bis 5,9-Fache (M2-44).
  const best = (work: () => unknown): number => Math.min(...[1, 2, 3].map(() => cpuTime(work)))
  const splitting = (text: string): number => best(() => text.split('\r\n').join('\n'))

  it.each([
    ['Umbrüche', start + filled('\r\n', rest)],
    ['kurze Zeilen', start + filled('a\r\n', rest)],
    ['Umbrüche mit einem Wagenrücklauf davor', start + filled('\r\r\n', rest)]
  ])(
    'Umbrüche von Windows kosten kaum mehr als das Teilen in Zeilen: %s',
    (_, text) => {
      expect(best(() => readBacklogFile(text, sha256))).toBeLessThan(2 * splitting(text))
    },
    60_000
  )

  // Die teuerste gemessene Form, rund 0,35 s: Jede Linie ist ein eigenes Stück Text. Den Unterschied zu `replaceAll` zeigt
  // sie nicht, wohl aber jeden weiteren Durchgang.
  it.each([
    ['ohne Kopf', filled('---\r\n', FILE_LENGTH)],
    ['unter dem Kopf', start + filled('---\r\n', rest)]
  ])(
    'Linien mit Umbrüchen von Windows, %s',
    (_, text) => {
      const reading = best(() => readBacklogFile(text, sha256))
      expect(reading).toBeLessThan(Math.max(ALLOWED, 2 * splitting(text)))
    },
    60_000
  )
})
