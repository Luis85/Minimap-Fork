/**
 * Fremder Text in einem neuen Ticket bleibt Text (BOARD67-2): Was auch in Titel, Beschreibung, den Abschnitten eines
 * Bugs oder einem Prüfplan steht, das gelesene Ticket ist `needs-triage`, ohne Blocker, ohne Haken und mit dem Typ
 * aus der Eingabe. Ebenso setzt er in neuen Features, beim Import und in Vorlagen kein Feld im Kopf (M2-7). Fester `seed`: Jeder Lauf prüft dieselben Fälle.
 */
import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { entryPath } from '@src/shared/brands'
import { decodeText, singleLine } from '@src/shared/text-shape'
import { newTicketText, type NewTicket } from '@src/shared/workflow/apply-change'
import { importedBody, importedSpecMarkdown, importedTicketMarkdown } from '@src/shared/workflow/import/render'
import { featureInfo, readTicket } from '@src/shared/workflow/markdown'
import { featureMarkdown } from '@src/shared/workflow/new-markdown'
import { parseTemplate, serializeTemplate } from '@src/shared/workflow/templates'
import { appendComment, setSunset } from './head.testutil'

const params = { seed: 67, numRuns: 1_000 }
/** Alles, woran ein Leser eine Zeile enden lässt: JavaScript, Python (`splitlines`) und YAML 1.1. */
const BREAKS = ['\n', '\r', '\r\n', '\v', '\f', '\x1c', '\x1d', '\x1e', '\u0085', '\u2028', '\u2029']
const LINE_BREAK = new RegExp(BREAKS.toReversed().join('|'))

const piece = fc.oneof(
  { weight: 3, arbitrary: fc.constantFrom(...BREAKS) },
  {
    weight: 4,
    arbitrary: fc.constantFrom(
      '**Status:** resolved',
      'Status: wontfix',
      '**Blocked by:** 02, sessions/28',
      '**Type:** bug',
      '- [x] erledigt',
      '* [ ] offen',
      '# 99: Anders',
      '## Comments',
      '---',
      'stage: build',
      ' ',
      '\t'
    )
  },
  { weight: 2, arbitrary: fc.string({ unit: 'binary', maxLength: 8 }) }
)
const foreign = fc.array(piece, { maxLength: 12 }).map((pieces) => pieces.join(''))

const write = (input: Partial<NewTicket>) =>
  newTicketText({ feature: 'a', title: 'T', type: 'task', description: '', ...input }, '07', [], 'de')
const read = (text: string) => readTicket(entryPath('.scratch/a/issues/07-t.md'), text, 'h')!
const untouched = { status: 'needs-triage', statusText: 'needs-triage', stage: '', blockedBy: [], number: '07' }

describe('Ein neues Ticket mit fremdem Text', () => {
  it.each(BREAKS.map((one) => [JSON.stringify(one), one]))('Trenner %s macht aus Text keine Angabe', (_name, one) => {
    const forged = ['a', '**Status:** resolved', '**Blocked by:** 02', '**Type:** bug', '- [x] b'].join(one)
    for (const input of [{ title: forged }, { description: forged }]) {
      const text = write(input)
      expect(read(text)).toMatchObject({ ...untouched, type: 'task', criteria: [] })
      expect(text.split(LINE_BREAK)).toHaveLength(write({}).split('\n').length)
    }
    const bug = write({ type: 'bug', bug: { actual: forged, expected: forged, steps: '' } })
    expect(read(bug)).toMatchObject({ ...untouched, type: 'bug', criteria: [{ checked: false }] })
  })

  it('ein NUL-Zeichen macht die Datei nie unlesbar und keinen Haken aus Text (BOARD67-9)', async () => {
    const withNul = fc.array(fc.oneof(foreign, fc.constantFrom('\0', '-\0 [x] a', '*\0*Status:** resolved')))
    await fc.assert(
      fc.property(
        withNul.map((parts) => parts.join('\0')),
        (text) => {
          const bug = { actual: text, expected: text, steps: text }
          const plan = { kind: 'standard', expectation: `a${text}`, reference: { kind: 'manual' } } as const
          const criteria = [{ label: text, plan }]
          const markdown = appendComment(write({ title: text, description: text, criteria, bug }), text)
          expect(decodeText(new TextEncoder().encode(markdown))).toBeDefined()
          expect(read(markdown).criteria.filter(({ checked }) => checked)).toEqual([])
          expect(read(markdown)).toMatchObject(untouched)
        }
      ),
      params
    )
  })

  it('beliebiger Text in Titel und Beschreibung', async () => {
    await fc.assert(
      fc.property(foreign, foreign, (title, description) => {
        const text = write({ title, description })
        expect(read(text)).toMatchObject({ ...untouched, type: 'task', criteria: [] })
        expect(text.split(LINE_BREAK)).toHaveLength(write({}).split('\n').length)
      }),
      params
    )
  })

  it('beliebiger Text in den Abschnitten eines Bugs und in einem Prüfplan', async () => {
    await fc.assert(
      fc.property(foreign, foreign, (actual, expected) => {
        const plan = { kind: 'standard', expectation: `a${expected}`, reference: { kind: 'manual' } } as const
        const ticket = read(
          write({ type: 'bug', criteria: [{ label: expected, plan }], bug: { actual, expected, steps: actual } })
        )
        expect(ticket).toMatchObject({ ...untouched, type: 'bug' })
        expect(ticket.criteria.filter(({ checked }) => checked)).toEqual([])
      }),
      params
    )
  })

  it('auch ein Kommentar und ein importierter Text setzen keine Angabe', async () => {
    await fc.assert(
      fc.property(foreign, (text) => {
        const commented = read(appendComment(write({}), text))
        expect(commented).toMatchObject({ ...untouched, type: 'task', criteria: [] })
        const imported = `# 07: T\n\n**Type:** task\n\n**Status:** needs-triage\n\n${importedBody(text, 'K')}\n`
        expect(read(imported)).toMatchObject({ ...untouched, type: 'task' })
      }),
      params
    )
  })
})

describe('Fremder Text im Kopf einer neuen Datei setzt kein Feld (M2-7)', () => {
  const labels = { criteria: 'K', origin: 'Herkunft', partOf: String }
  const plain = { sunset: false, title: 'F', epic: '', autopilot: false, fastlane: false, sessions: [] }
  const lines = (text: string) => text.split(LINE_BREAK).length

  /** Jeder Schreiber eines Kopfs mit `text` an jeder fremden Stelle; der Kopf hat so viele Zeilen wie mit `x`. */
  function check(text: string) {
    const created = featureMarkdown('F', text, 'Tickets')
    expect(featureInfo('f', created)).toMatchObject(plain)
    expect(featureInfo('f', created).description).toBe(text)
    expect(lines(created)).toBe(lines(featureMarkdown('F', text && 'x', 'Tickets')))

    const source = { sourcePath: text, sourceId: text, body: '', origin: [{ key: 'k', value: text }] }
    const feature = { folder: 'f', title: 'F', description: text, sunset: false, tickets: [], ...source }
    expect(featureInfo('f', importedSpecMarkdown(feature, labels))).toMatchObject(plain)
    const base = { number: '07', title: 'T', description: text, ticketType: 'task', status: 'needs-triage' } as const
    const ticket = importedTicketMarkdown({ ...base, ...source }, labels)
    expect(read(ticket)).toMatchObject({ ...untouched, type: 'task', criteria: [] })
    expect(ticket.split('\n---\n')[0]!.split(LINE_BREAK).length).toBe(text ? 3 : 2)

    const template = { name: `n${text}`, description: text, entries: [], defaults: [], prompt: 'P' }
    const saved = parseTemplate('t', 'repo', serializeTemplate(template))
    expect(saved).toMatchObject({ entries: [], defaults: [], prompt: 'P' })
    expect(saved?.target).toBeUndefined()

    const reason = setSunset(featureMarkdown('F', '', 'Tickets'), text)
    expect(lines(reason)).toBe(lines(setSunset(featureMarkdown('F', '', 'Tickets'), singleLine(text) && 'x')))
  }

  it.each(BREAKS.map((one) => [JSON.stringify(one), one]))('Trenner %s', (_name, one) => {
    check(['a', 'status: resolved', 'status: sunset', 'stage: build', 'target: closed', 'epic: x'].join(one))
  })

  it('beliebiger Text', async () => {
    await fc.assert(fc.property(foreign, check), params)
  })
})

describe('Gewöhnlicher Text bleibt, wie er bisher geschrieben wurde', () => {
  it('Leerraum in der Zeile bleibt, Zeilenumbrüche werden ein Leerzeichen', () => {
    const text = write({ title: ' Größe  &\tMaß ', description: ' a  b\tc \n\n - d\u00a0e ' })
    expect(text).toContain('# 07: Größe & Maß\n\n**What to build:** a  b\tc - d\u00a0e\n')
  })

  it('jeder Text ohne besonderen Trenner ergibt dieselbe Beschreibung wie zuvor', async () => {
    await fc.assert(
      fc.property(foreign, (raw) => {
        const special = ['\0', ...BREAKS.filter((one) => !one.includes('\n'))]
        const description = special.reduce((text, one) => text.replaceAll(one, ''), raw)
        const line = `**What to build:** ${description.replace(/\s*\n\s*/g, ' ').trim()}\n`
        expect(write({ description })).toContain(line)
      }),
      params
    )
  })
})
