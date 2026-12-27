/**
 * Der Rumpf einer Akte in Minimap (native-pull-requests/36): Dieselbe Beschreibung vermehrt sich nicht, und eigene
 * Abschnitte bleiben einmal stehen, mit echter Datei. Dieselben Fälle für das Skript stehen in
 * `tests/unit/scripts/pr-record-rumpf.test.ts`.
 */
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { parseRecord } from '@src/shared/pull-request-record'
import { parseRecordFile, syncedBody } from '@scripts/lib/pr-record.mjs'
import { bodyText, readBody } from '@src/shared/record-body'
import { bodyOf, countOf, describing, headings, ownSections } from '../../shared/record-headings.testutil'
import { github, head, id, setup } from './unsavable.testutil'

let folder: AbsolutePath
beforeEach(async () => {
  folder = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-rumpf-'))))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const mirror = '## Kommentare auf GitHub\n\n- 2026-12-21 · kim · hallo\n\nEigener Text'
const own = `${ownSections}\n\n${mirror}`
const ticket = '.scratch/a/issues/01-csv.md'

async function open(rest = own, platform: typeof github | null = github) {
  const service = await setup('eigen: x', { platform }, folder)
  await service.write(service.text.replace('## Kommentare\n', `${rest}\n`))
  service.interact.mockImplementation(async (_root, item, request) => ({
    value: request.op === 'pull' ? { ...item, description: request.previous } : item
  }))
  const pull = async (description: string) => {
    const at = { repository: github.repository, number: 42, login: 'ann', head }
    const local = (await service.shown()).item.description
    const request = { op: 'pull' as const, ...at, previous: description, local }
    expect(await service.change({ kind: 'remote', id, request })).toHaveProperty('value')
  }
  const form = async (description: string, tickets: string[] = [], title = 'CSV') => {
    const action = { kind: 'edit' as const, id, title, description, tickets, copyPackageTickets: [] }
    expect(await service.change(action)).toHaveProperty('value')
  }
  const body = async () => bodyOf((await service.now())!)
  return { ...service, pull, form, body }
}

describe.each(['pull', 'form'] as const)('eine Beschreibung mit einer Überschrift der Akte: %s', (way) => {
  it.each(headings)('vermehrt sich nicht, und geändert steht nur die neue da: %s', async (heading) => {
    const service = await open()
    const send = service[way]
    await send(describing(heading, 'alt'))
    const first = await service.body()
    expect(first).toContain(describing(heading, 'alt'))
    await send(describing(heading, 'alt'))
    await send(describing(heading, 'alt').replaceAll('\n', '\r\n'))
    expect(await service.body()).toBe(first)
    const text = (await service.now())!
    expect((await service.shown()).item.description).toBe(describing(heading, 'alt'))
    expect(parseRecordFile(text)?.description).toBe(describing(heading, 'alt'))
    expect(parseRecord(text)?.sections).toBe(own)
    expect(await service.change({ kind: 'stage', id, stage: 'design' })).toHaveProperty('value')
    expect((await service.body()).replace('Stufe: design', 'Stufe: ideation')).toBe(first)
    await send(describing(heading, 'neu'))
    const next = await service.body()
    expect(next).toContain(describing(heading, 'neu'))
    expect(next).not.toContain('alt ')
    expect(next).toContain(own)
    expect(countOf(next, '- meins')).toBe(3)
  })
})

it.each(['Kurz', 'alt oben'])('lässt nach dem Holen von „%s“ nichts von der alten Beschreibung übrig', async (text) => {
  const { pull, body } = await open()
  await pull(describing('## Kommentare', 'alt'))
  await pull(text)
  expect((await body()).split('\n\n').slice(2).join('\n\n')).toBe(`${text}\n\n${own}\n`)
})

it('ersetzt beim Kürzen im Formular die ganze gezeigte Beschreibung', async () => {
  const { pull, form, body, shown } = await open()
  await pull(describing('## Kommentare', 'alt'))
  await form('Geändert')
  expect((await shown()).item.description).toBe('Geändert')
  const next = await body()
  expect(next).not.toContain('alt ')
  expect(next).toContain(own)
  await pull(describing('## Kommentare', 'neu'))
  expect(await body()).not.toContain('alt ')
})

it('schreibt gewählte Tickets in den gezeigten Teil und lässt eine geholte Beschreibung, wie sie ist', async () => {
  const { pull, form, body, shown } = await open()
  const text = describing('## Kommentare', 'alt')
  for (const _ of [1, 2, 3]) await form(text, [ticket])
  expect((await shown()).item).toMatchObject({
    description: `${text}\n\n## Tickets\n\n- \`${ticket}\``,
    tickets: [ticket]
  })
  expect(countOf(await body(), '## Tickets')).toBe(1)
  await pull(text)
  expect(await body()).toContain(`\n\n${text}\n\n<!--`)
  expect((await shown()).item.tickets).toEqual([])
})

it.each(['# Eigen', 'Vorwort\n\n# Eigen', 'Vorwort\n\n# CSV', '# CSV', ''])(
  'behält die eigene Überschrift bei Stufe, Übernehmen und Speichern, nur der Titel folgt: „%s“',
  async (first) => {
    const service = await open()
    await service.write((await service.now())!.replace('# CSV', first))
    const check = async (title: string) => {
      const body = await service.body()
      expect(body).toContain(`\n${(first || '# CSV').replace('# CSV', '# ' + title)}\n`)
      expect(body.match(/^# .*/gm)).toHaveLength(1)
      expect(countOf(body, '`' + id + '` · ')).toBe(1)
      expect(body).toContain(own)
    }
    expect(await service.change({ kind: 'stage', id, stage: 'design' })).toHaveProperty('value')
    await check('CSV')
    await service.pull('Erster Stand')
    await check('CSV')
    await service.form('Neue Fassung', [], 'Anderer Titel')
    await check('Anderer Titel')
    await service.pull('Letzter Stand')
    await check('Anderer Titel')
  }
)

describe.each(['pull', 'form'] as const)('Schutz der eigenen Abschnitte bei %s', (way) => {
  it('sichert den umbenannten Abschnitt und übernimmt die Beschreibung vollständig', async () => {
    const service = await open()
    const text = 'Text\n\n## Kommentare\n\nAus dem PR'
    await service[way](text)
    await service.write(
      (await service.now())!.replace('## Kommentare\n\nAus dem PR', '## Notizen\n\nAus dem PR\n\nMeine Notiz')
    )
    await service[way](text)
    expect(await service.body()).toContain('Meine Notiz')
    expect((await service.shown()).item.description).toBe(text)
  })
  it('schützt alte längere Überschriften unbekannter Herkunft', async () => {
    const service = await open('## Kommentare zum Code\n\n- Meine Notiz\n\n' + own)
    await service[way]('Neu')
    expect(await service.body()).toContain('- Meine Notiz')
    expect((await service.shown()).item.description).toBe('Neu')
  })
})

describe.each(['pull', 'form'] as const)('Herkunft im Dienst bei %s', (way) => {
  const note = 'Interne Notiz'
  it.each(['### Notizen', 'Notizen'])('bewahrt die umgeschriebene Passage „%s“ privat', async (heading) => {
    const service = await open()
    const block = '## Kommentare\n\nAus dem PR'
    const text = 'Text\n\n' + block
    await service[way](text)
    await service.write((await service.now())!.replace(block, heading + '\n\n' + note))
    expect((await service.shown()).item.description).toBe('Text')
    for (const next of [text, text, 'Neu', 'Neu']) {
      await service[way](next)
      expect((await service.shown()).item.description).toBe(next)
      expect(countOf(await service.body(), note)).toBe(1)
    }
  })
  it.each(['', '## Kommentare\n\n- Eigen\n\n'])(
    'übernimmt auch bei gleicher ID keine kopierte Endezeile nach „%s“',
    async (local) => {
      const service = await open()
      const original = (await service.now())!
      await service[way]('A\n\n## Kommentare\n\n' + note)
      const copied = (await service.body()).split('A\n\n')[1]!.split(' -->')[0] + ' -->'
      await service.write(original.replace(own, local + copied + '\n\n' + own))
      expect((await service.shown()).item.description).not.toContain(note)
      for (const next of ['Neu', 'Neu', 'Kurz']) {
        await service[way](next)
        expect((await service.shown()).item.description).toBe(next)
        const body = await service.body()
        expect(countOf(body, copied)).toBe(1)
        expect(body).toContain(local + copied + '\n\n' + own)
      }
    }
  )
})

it.each(['  ## Kommentare', '##\tKommentare', 'Kommentare\n-----------', '## **Kommentare**'])(
  'hält beim Ändern der Tickets den folgenden Absatz unter „%s“ vollständig',
  async (next) => {
    const { pull, form, body, shown } = await open()
    const after = next + '\n\nAus der Beschreibung\n\n## Danach\n\nEnde'
    const description = 'Anfang\n\n## Tickets\n\n- `' + ticket + '`\n\n' + after
    await pull(description)
    const selected = ['.scratch/a/issues/02-neu.md']
    await form(description, selected)
    const updated = (await shown()).item
    expect(updated.tickets).toEqual(selected)
    expect(updated.description).toBe(description.replace(ticket, selected[0]!))
    expect(await body()).toContain(own)
  }
)

it('liest und ersetzt für die Auswahl nur die Ticketliste außerhalb der Codebeispiele', async () => {
  const { pull, form, shown } = await open()
  const example = '~~~md\n## Tickets\n\n- `' + ticket + '`\n~~~\n\nBeschreibung'
  await pull(example)
  expect((await shown()).item.tickets).toEqual([])
  const selected = '.scratch/a/issues/02-neu.md'
  await form(example, [selected])
  const updated = (await shown()).item
  expect(updated.description).toBe(example + '\n\n## Tickets\n\n- `' + selected + '`')
  expect(updated.tickets).toEqual([selected])
})

it('grenzt ein erst nach dem Holen geschriebenes Log von der offenen Codeprobe des Pull Requests ab', async () => {
  const { pull, now, shown, write, body } = await open()
  const desc = 'Zeile\n\n~~~sh\n# Beispiel'
  const local = '~~~log\nNur lokal\n~~~'
  await pull(desc)
  await write((await now())!.trimEnd() + '\n\n' + local + '\n')
  expect((await shown()).item.description).toBe(desc)
  await pull('Neu')
  expect(await body()).toContain(own)
  expect(await body()).toContain(local)
})

it('erhält Anmerkungen und ein Codebeispiel innerhalb des Ticketabschnitts', async () => {
  const { pull, form, shown } = await open()
  const aside = 'Eigene Begründung\n\n~~~md\n- `.scratch/b/issues/15-beispiel.md`\n~~~'
  const original = 'Tickets\n-------\n\n- `' + ticket + '`\n\n' + aside
  const next = '.scratch/a/issues/03-neu.md'
  await pull(original)
  expect((await shown()).item.tickets).toEqual([ticket])
  await form(original, [next])
  expect((await shown()).item).toMatchObject({ description: original.replace(ticket, next), tickets: [next] })
})

it('behält beim Hinzufügen eines Tickets den Prüfstand der bisherigen Auswahl', async () => {
  const { pull, form, shown } = await open()
  const original = '## Tickets\n\n- `' + ticket + '` · gebaut, Kontrolle der zweiten Seite offen'
  const other = '.scratch/a/issues/03-neu.md'
  await pull(original)
  await form(original, [ticket, other])
  expect((await shown()).item).toMatchObject({
    description: original + '\n- `' + other + '`',
    tickets: [ticket, other]
  })
})

it('erhält beim Abwählen die Erklärung mit einem Ticketverweis im Satz', async () => {
  const { pull, form, shown } = await open()
  const original = '## Tickets\n\nSiehe `' + ticket + '` für den Test. Noch offen ist der Abbruch.'
  await pull(original)
  await form(original, [])
  const { item } = await shown()
  expect(item.tickets).toEqual([])
  expect(item.description).toContain('für den Test. Noch offen ist der Abbruch.')
  expect(item.description).toContain('Siehe')
})

it('fügt einen neuen Verweis auch vor die bisherige Auswahl ein, ohne den Stand zu vertauschen', async () => {
  const { pull, form, shown } = await open()
  const current = '- `' + ticket + '` · noch offen'
  const original = '## Tickets\n\n' + current
  const other = '.scratch/a/issues/03-neu.md'
  await pull(original)
  await form(original, [other, ticket])
  expect((await shown()).item).toMatchObject({
    description: '## Tickets\n\n- `' + other + '`\n' + current,
    tickets: [other, ticket]
  })
})

describe('Die Auswahl im bearbeiteten Ticketabschnitt', () => {
  const b = '.scratch/a/issues/02-neu.md'
  const c = '.scratch/a/issues/03-neu.md'
  const row = (path: string) => '- `' + path + '`'
  const note = '\n  - Prüfung offen bei CSV'
  const annotated = row(ticket) + note
  const both = annotated + '\n' + row(b)
  const list = 'Vorwort\n\n## Tickets\n\n'

  it.each([
    { name: 'anhängen', selected: [ticket, b, c], expected: both + '\n' + row(c) },
    { name: 'umordnen', selected: [b, ticket], expected: row(b) + '\n' + annotated },
    { name: 'dazwischen', selected: [ticket, c, b], expected: annotated + '\n' + row(c) + '\n' + row(b) }
  ])('lässt beim Ändern den Unterpunkt am richtigen Ticket ($name)', async ({ selected, expected }) => {
    const { pull, form, shown, body } = await open()
    await pull(list + both)
    await form(list + both, selected)
    expect((await shown()).item).toMatchObject({ description: list + expected, tickets: selected })
    await form(list + expected, selected)
    expect((await shown()).item.description).toBe(list + expected)
    expect(await body()).toContain(own)
  })

  it('bewahrt beim Abwählen den Bezug zum eingerückten Vermerk', async () => {
    const { pull, form, shown } = await open()
    const original = list + row(b) + '\n' + annotated
    await pull(original)
    await form(original, [b])
    expect((await shown()).item).toMatchObject({
      description: original.replace(ticket, '01-csv.md'),
      tickets: [b]
    })
  })

  it.each(['    ', '~~~md\n'])('lässt ein Beispiel stehen und wertet es nicht als Auswahl (%s)', async (before) => {
    const { pull, form, shown } = await open()
    const example = '\n\nBeispiel\n\n' + before + row(c)
    await pull(list + row(ticket) + example)
    expect((await shown()).item.tickets).toEqual([ticket])
    await form(list + row(ticket) + example, [b])
    expect((await shown()).item).toMatchObject({ tickets: [b], description: list + row(b) + example })
  })

  it('fügt einen neuen Abschnitt vor einem bis zum Ende offenen Beispiel ein', async () => {
    const { pull, form, shown } = await open()
    const example = '~~~md\n## Tickets\n\n' + row(c)
    const original = 'Vorwort\n\n' + example
    await pull(original)
    expect((await shown()).item.tickets).toEqual([])
    await form(original, [ticket])
    expect((await shown()).item).toMatchObject({
      tickets: [ticket],
      description: list + row(ticket) + '\n\n' + example
    })
  })

  it('ordnet zwei Verweise um, ohne die Aussage des eigenen Satzes zu ändern', async () => {
    const { pull, form, shown, now } = await open()
    const sentence = '`' + ticket + '` hängt von `' + b + '` ab.'
    await pull(list + sentence)
    await form(list + sentence, [b, ticket])
    const first = (await shown()).item
    expect(first.tickets).toEqual([b, ticket])
    expect(countOf(first.description, sentence)).toBe(1)
    await form(first.description, [b, ticket])
    expect((await shown()).item.description).toBe(first.description)
    expect(parseRecordFile((await now())!)?.description).toBe(first.description)
  })
})

it('lässt beim Abwählen das Ziel eines erklärenden Markdown-Links erreichbar', async () => {
  const { pull, form, shown } = await open()
  const original = '## Tickets\n\n- [CSV](' + ticket + ') · Prüfung der Spalten noch offen'
  await pull(original)
  expect((await shown()).item.tickets).toEqual([ticket])
  await form(original, [])
  const { item } = await shown()
  expect(item.tickets).toEqual([])
  expect(item.description).toBe(original.replace(ticket, '<' + ticket + '>'))
})

describe('Ticketverweise im eigenen Text', () => {
  const b = '.scratch/a/issues/02-neu.md'
  const c = '.scratch/a/issues/03-neu.md'
  const row = (path: string) => '- `' + path + '`'
  const list = '## Tickets\n\n'

  it.each([
    ['mit Abstand', '- [CSV]( ' + ticket + ' ) · Prüfung'],
    ['als Referenz', '- [CSV][csv] · Prüfung\n\n[csv]: ' + ticket],
    ['mit Titel', 'Siehe [CSV](  ' + ticket + ' "Aufgabe" ) für die Eingabe.']
  ])('lässt beim Abwählen die Adresse %s erhalten', async (_kind, link) => {
    const { pull, form, shown } = await open()
    const original = list + link
    await pull(original)
    expect((await shown()).item.tickets).toEqual([ticket])
    await form(original, [])
    expect((await shown()).item).toMatchObject({
      tickets: [],
      description: original.replace(ticket, '<' + ticket + '>')
    })
  })

  it('lässt den zweiten Verweis unter der Unterüberschrift', async () => {
    const { pull, form, shown, now } = await open()
    const sentence = 'Siehe `' + ticket + '` für CSV.'
    const original = list + row(ticket) + '\n' + row(b) + '\n\n### Noch offen\n\n' + sentence
    await pull(original)
    const selected = [ticket, b, c]
    await form(original, selected)
    const first = (await shown()).item
    expect(first.tickets).toEqual(selected)
    expect(first.description).toBe(original + '\n' + row(c))
    await form(first.description, selected)
    expect(parseRecordFile((await now())!)?.description).toBe(first.description)
  })

  it('ordnet eine Anmerkung beim Abwählen nicht dem vorangehenden Unterabschnitt zu', async () => {
    const { pull, form, shown } = await open()
    const remaining = '### Noch offen\n\n' + row(b) + ' · hier erst prüfen'
    const original = list + row(ticket) + '\n\n' + remaining
    await pull(original)
    await form(original, [b])
    const edited = (await shown()).item
    expect(edited.tickets).toEqual([b])
    expect(edited.description).toContain(remaining)
  })

  it('verschiebt beim Umordnen keine Begründung aus ihrem Absatz', async () => {
    const { pull, form, shown } = await open()
    const reason = '### Für CSV\n\nSiehe `' + ticket + '` für die Ausgabe.'
    const issue = '### Für die Eingabe\n\nSiehe `' + b + '` zum Einlesen.'
    const original = list + reason + '\n\n' + issue
    await pull(original)
    await form(original, [b, ticket])
    const edited = (await shown()).item
    expect(edited.tickets).toEqual([b, ticket])
    expect(edited.description).toContain(reason + '\n\n' + issue)
  })
})

const withSlash = { ...github, url: github.url + '/' }
it.each([
  { way: 'pull', kind: 'gekoppelt', platform: github },
  { way: 'form', kind: 'gekoppelt', platform: github },
  { way: 'pull', kind: 'mit Schrägstrich', platform: withSlash },
  { way: 'form', kind: 'mit Schrägstrich', platform: withSlash },
  { way: 'form', kind: 'lokal', platform: null }
] as const)(
  'schützt ein Zitat vor dem nächsten Abgleich, wenn $way erst den Verweis definiert ($kind)',
  async ({ way, platform }) => {
    const quote = '- 2026-12-22 · kim · Von Hand ergänzt ([Link](' + github.url + '#issuecomment-120))'
    const excerpt =
      '## Übergaben\n\nFür später aufheben\n\n## [Kommentare auf GitHub]\n\n' + quote + '\n\nEnde des Auszugs'
    const description = 'Neu\n\n[Kommentare auf GitHub]: ' + github.url
    const service = await open(excerpt, platform)
    await service[way](description)
    const before = await service.body()
    expect(before).toContain(quote)
    const sync = (text: string) =>
      bodyText(
        syncedBody(readBody(text, undefined, id), { ...github, body: description, comments: [] }, (rest) => rest)
      )
    const after = sync(before)
    expect(after).toContain(quote)
    expect(after).toContain('Ende des Auszugs')
    expect(sync(after)).toBe(after)
  }
)
