/** E306: Beim Bearbeiten der Auswahl bleiben mehrzeilige Ticketverweise und ihre Prüfvermerke lesbar. */
import { expect, it } from 'vitest'
import { parseRecordFile } from '@scripts/lib/pr-record.mjs'
import { id, setup, ticket } from './unsavable.testutil'

const list = 'Vorwort\n\n## Tickets\n\n'
const local = '## Kommentare\n\nIntern'
const other = '.scratch/a/issues/02-neu.md'
const next = '.scratch/a/issues/03-neu.md'
const row = (path: string) => '- `' + path + '`'
const inline = '[CSV](\n  ' + ticket + '\n) · Prüfung'
const reference = '[CSV][csv] · Prüfung\n\n[csv]:\n  ' + ticket
const note = '\n  - Abbruch offen'

async function select(section: string, before: string[], tickets: string[], expected: string) {
  const service = await setup('eigen: x')
  await service.write(service.text.replace('Export\n\n## Kommentare', list + section + '\n\n' + local))
  expect((await service.shown()).item.tickets).toEqual(before)
  expect(await service.change({ kind: 'stage', id, stage: 'design' })).toHaveProperty('value')
  for (let i = 0; i < 2; i++) {
    const { description } = (await service.shown()).item
    const action = { kind: 'edit' as const, id, description, tickets, copyPackageTickets: [], title: 'CSV' }
    expect(await service.change(action)).toHaveProperty('value')
    expect((await service.shown()).item, section).toMatchObject({ description: list + expected, tickets })
    const text = (await service.now())!
    expect(parseRecordFile(text)?.description).toBe(list + expected)
    expect(text).toContain(local)
  }
}

it.each([
  ['Direktlink', inline],
  ['Definition', reference]
])('erhält bei der Abwahl das mehrzeilige Ziel (%s)', async (_name, section) => {
  await select(section, [ticket], [], section.replace(ticket, '<' + ticket + '>'))
})

it('hängt neue Tickets erst hinter der Klammer und dem Linktitel an', async () => {
  for (const section of [
    inline,
    '[CSV](\n  ' + ticket + '\n  "Spalten (offen)"\n) · Prüfung',
    '[CSV](' + ticket + '\n  "Spalten und\nZeilen") · Prüfung',
    reference + '\n  "Spalten und Zeilen"',
    '[csv]: ' + ticket + "\n  'Spalten'"
  ]) {
    await select(section, [ticket], [ticket, other], section + '\n' + row(other))
  }
})

it('ordnet vollständige Listenpunkte samt mehrzeiligem Ziel und Vermerk um', async () => {
  const annotated = '- ' + inline + note
  const both = annotated + '\n' + row(other)
  await select(both, [ticket, other], [other, ticket], row(other) + '\n' + annotated)
  await select(both, [ticket, other], [ticket, next, other], annotated + '\n' + row(next) + '\n' + row(other))
  await select(both, [ticket, other], [other], both.replace(ticket, '<' + ticket + '>'))
})

it('lässt mehrzeilige Beispiele unberührt und behält bei Abwahl die Verweise im Satz', async () => {
  const examples = '\n\n~~~md\n' + inline + '\n~~~\n\n    [csv]:\n      ' + ticket
  const sentence = inline + ' und [Eingabe](\n  ' + other + '\n) gehören zusammen.'
  await select(sentence + examples, [ticket, other], [other], sentence.replace(ticket, '<' + ticket + '>') + examples)
})

it('erhält Verweise in Listen und Zitaten samt Linktitel', async () => {
  for (const section of [
    '[CSV][csv]\n\n- [csv]:\n  ' + ticket,
    '[CSV][csv]\n\n> [csv]:\n> ' + ticket + '\n> "Titel"',
    '> [CSV](\n> ' + ticket + '\n> "Titel"\n> )'
  ]) {
    await select(section, [ticket], [], section.replace(ticket, '<' + ticket + '>'))
    await select(section, [ticket], [ticket, other], section + '\n' + row(other))
  }
})

it('lässt vor einer Definition die nötige Leerzeile, wenn eine Ticketzeile davor kommt', async () => {
  const section = '[csv]:\n  ' + ticket + '\n\n[CSV][csv]'
  await select(section, [ticket], [other, ticket], row(other) + '\n\n' + section)
})

it('lässt umgebrochene und maskierte Namen an der zugehörigen Definition', async () => {
  for (const section of [
    '[CSV][csv Datei]\n\n[csv\n  Datei]:\n  ' + ticket,
    '[csv\n Datei]: ' + ticket + '\n\n[CSV][csv Datei]',
    '[csv\\]]:\n  ' + ticket + '\n\n[CSV][csv\\]]'
  ]) {
    await select(section, [ticket], [], section.replace(ticket, '<' + ticket + '>'))
  }
})

it('erkennt den Listenanfang auch bei einem Umbruch in der Beschriftung', async () => {
  const annotated = '- [CSV\n  Datei](\n  ' + ticket + '\n  )' + note
  const both = annotated + '\n' + row(other)
  await select(both, [ticket, other], [ticket, next, other], annotated + '\n' + row(next) + '\n' + row(other))
})

it('setzt eine neu gewählte Ticketzeile mit Abstand vor die mehrzeilige Definition', async () => {
  const section = '[csv\n Datei]: <' + ticket + '>\n\n[CSV][csv Datei]'
  await select(section, [], [ticket], row(ticket) + '\n\n' + section)
})

it('behält beim Abwählen des äußeren Tickets das gewählte untergeordnete Ticket', async () => {
  const section = row(ticket) + '\n    ' + row(other)
  await select(section, [ticket, other], [other], section.replace(ticket, '01-csv.md'))
})

it('erhält getrennte Listeneinträge mit ihren Vermerken beim Umordnen jeweils einmal', async () => {
  const a = row(ticket) + '\n  Vermerk A'
  const b = row(other) + '\n  Vermerk B'
  await select(a + '\n\n' + b, [ticket, other], [other, ticket], b + '\n\n' + a)
})

it('trennt eine neue Ticketzeile vom folgenden eigenen Absatz mit einem Verweis', async () => {
  const link = '[Früher](' + ticket + ')'
  const section = link + '\n' + row(ticket) + '\n' + row(other)
  await select(section, [ticket, other], [other, ticket], row(other) + '\n\n' + link + '\n' + row(ticket))
})

it.each([
  ['Zitat', '> ~~~md\n> ' + row(next) + '\n> ~~~'],
  ['Zitat mit Link', '> ```md\n> [Beispiel](' + next + ')\n> ```'],
  ['Zitat im Zitat', '> > ~~~md\n> > ' + row(next) + '\n> > ~~~'],
  ['Zitatzeichen im Code', '> ~~~md\n> > ' + row(next) + '\n> ~~~'],
  ['Zaun im Code', '> ~~~md\n> > ~~~\n> ' + row(next) + '\n> ~~~'],
  ['Zitat in einer Liste', '- > ~~~md\n  > ' + row(next) + '\n  > ~~~'],
  ['eingerücktes Beispiel im Zitat', '>     ' + row(next)]
])('erkennt im Codebeispiel keinen Ticketverweis (%s)', async (_kind, example) => {
  const section = row(ticket) + '\n' + example
  await select(section + '\n' + row(other), [ticket, other], [ticket], section)
})

it('hält eingerückte Beispiele am Anfang auch vor einer neuen Auswahl aus der Ticketliste heraus', async () => {
  const example = '    ' + row(next)
  await select(example + '\n' + row(ticket), [ticket], [other], example + '\n' + row(other))
  await select(example, [], [ticket], example + '\n' + row(ticket))
})

it('liest nach dem Ende des Beispiels die echten Verweise im Zitat', async () => {
  const section = row(ticket) + '\n> ~~~md\n> > Text\n> ~~~\n> ' + row(other)
  await select(section, [ticket, other], [ticket], section.replace(other, '02-neu.md'))
})

it.each([
  ['Einzug', '    > ~~~md\n    > ' + row(next) + '\n    > ~~~'],
  ['Unterliste', '  - > ~~~md\n    > ' + row(next) + '\n    > ~~~'],
  ['Nummer', '    > ~~~md\n    > ' + row(next) + '\n    > ~~~'],
  ['eingerückter Code', '    >     ' + row(next)]
])('erhält nach der Abwahl das eingerückte Zitat in der Liste (%s)', async (kind, quote) => {
  const parent = kind === 'Nummer' ? row(ticket).replace('- ', '10. ') : row(ticket)
  const section = [parent, quote, row(other)].join('\n')
  await select(section, [ticket, other], [other], section.replace(ticket, '01-csv.md'))
})

const namedLink = '[Ticket][csv]\n\n- > [csv]:'
const title = namedLink + '\n  >   ' + ticket + '\n  >   "Titel"'

it.each([namedLink + ' ' + ticket, title])('behält das Ziel einer Definition im Listenzitat (%s)', async (section) => {
  await select(section, [ticket], [], section.replace(ticket, '<' + ticket + '>'))
})

it('setzt eine Ergänzung erst nach dem Titel einer Definition im Listenzitat', async () => {
  await select(title, [ticket], [ticket, other], title + '\n' + row(other))
})

it.each([
  ['derselbe Pfad', row(ticket)],
  ['anderer Pfad', row(next)]
])('trennt zwei benachbarte Zitate in eigenen Listenpunkten (%s)', async (_kind, code) => {
  const section = ['- > Beschreibung', '- >     ' + code, row(other)].join('\n')
  await select(row(ticket) + '\n' + section, [ticket, other], [other], section)
})

it('erhält das zweite Zitat im eingerückten Unterpunkt als eigenes Codebeispiel', async () => {
  const section = [row(ticket), '    - > Beschreibung', '    - >     ' + row(ticket), row(other)].join('\n')
  await select(section, [ticket, other], [other], section.replace(ticket, '01-csv.md'))
})

it.each([
  ['Codebeispiel', '- > ~~~\n  > ' + row(next) + '\n  > ~~~\n' + row(other)],
  ['Ticket', '- > ' + row(other)]
])('ein offener Zaun endet im eigenen Listenzitat, danach folgt ein %s', async (_kind, following) => {
  const section = ['- > ~~~md', '  > ' + row(next), following].join('\n')
  await select(row(ticket) + '\n' + section, [ticket, other], [other], section)
})

it('fügt hinter einer Linkdefinition das neue Ticket erst nach ihrem eingerückten Beispiel ein', async () => {
  const section = '[csv]: ' + ticket + '\n    ' + row(next)
  await select(section, [ticket], [ticket, other], section + '\n' + row(other))
})

it.each([
  ['Listenpunkt', '    - "Datei 1"'],
  ['Zitat', '    > "Titel"'],
  ['Nummer', '    1. (Titel)'],
  ['echter Titel', '    "Tabelle"']
])('trennt hinter einer Linkdefinition Titel und Beispiel (%s)', async (_kind, line) => {
  const section = ['[Ticket][csv]', '', '[csv]: ' + ticket, line, '    ' + row(next)].join('\n')
  await select(section, [ticket], [ticket, other], section + '\n' + row(other))
})

it('erhält nach einer Definition die Fortsetzung im selben Zitat', async () => {
  const section = ['[Ticket][csv]', '', '> [csv]: ' + ticket, '    > - "X"', '    ' + row(next)].join('\n')
  await select(section, [ticket, next], [ticket, other], section.replace(next, '03-neu.md') + '\n' + row(other))
})
