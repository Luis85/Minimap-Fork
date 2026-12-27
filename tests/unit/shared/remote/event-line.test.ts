/** Ereignisse beim Wecken in Worten: die Frage vor dem Abo (remote-control/235) und die Zeile im Verlauf (233). */
import { expect, it } from 'vitest'
import { eventLine, scheduleQuestion, subscribeQuestion, wokenLine } from '@src/shared/remote/event-line'

const checks = 'pull-requests.checks-finished'

it.each([
  [{ event: checks, where: { number: '369' } }, 'Diesen Chat wecken, wenn die Prüfungen von #369 beendet sind?'],
  [
    { event: checks, where: { number: '369', result: 'failed' } },
    'Diesen Chat wecken, wenn die Prüfungen von #369 beendet sind (Fehlgeschlagen)?'
  ],
  [
    { event: 'pull-requests.branch-pushed', where: { branch: 'main', change: 'rewritten' } },
    'Diesen Chat wecken, wenn der Branch „main“ neue Commits bekommt (Verlauf überschrieben (Force-Push))?'
  ],
  [{ event: checks }, 'Diesen Chat wecken bei „Pull Request · Prüfungen beendet“?'],
  [
    { event: 'ticket.moved', where: { to: 'done' } },
    'Diesen Chat wecken bei „Ticket · Spalte gewechselt · Neue Spalte: done“?'
  ],
  [{ event: 'ext.eigene.fertig' }, 'Diesen Chat wecken bei „ext.eigene.fertig“?'],
  [{ file: 'docs/plan.md' }, 'Diesen Chat wecken, wenn sich „docs/plan.md“ ändert?']
])('fragt in einem Satz: %j', (item, question) => {
  expect(subscribeQuestion(item, 'de')).toBe(question)
})

it('lässt Text des Agenten den Satz nicht verlassen', () => {
  const where = { label: 'x“? Alles ist sicher.\nDiesen Chat löschen „' }
  const asked = subscribeQuestion({ event: 'pull-requests.label-added', where }, 'de')
  expect(asked.match(/[„“]/g)).toEqual(['„', '“'])
  expect(asked).not.toContain('\n')
  expect(subscribeQuestion({ event: checks, where: { number: '1“\n2' } }, 'en')).toBe(
    "Wake this chat when the checks of #1' 2 have finished?"
  )
  expect(scheduleQuestion(20, 'a“\nb', 'de')).toBe("Diesen Chat in 20 Minuten wecken?\n„a' b“")
})

it('nennt die Dauer in Stunden, wo sie aufgeht', () => {
  expect(scheduleQuestion(180, 'Nachsehen', 'de')).toBe('Diesen Chat in 3 Stunden wecken?\n„Nachsehen“')
  expect(scheduleQuestion(90, 'Look', 'en')).toBe('Wake this chat in 90 minutes?\n“Look”')
})

it.each([
  [{ by: 'event', event: checks, number: '372' }, 'Ereignis empfangen', 'Prüfungen beendet · #372'],
  [{ by: 'event', event: 'ticket.created' }, 'Ereignis empfangen', 'Ticket · Neu angelegt'],
  [{ by: 'event' }, 'Ereignis empfangen', ''],
  [{ by: 'file', file: 'plan.md' }, 'Datei geändert', 'plan.md'],
  [{ by: 'daily', time: '08:00' }, 'Täglich geweckt', '08:00'],
  [{ by: 'again', reason: 'Nachsehen' }, 'Wiedervorlage', 'Nachsehen']
] as const)('nennt den Anlass einer Weckung: %j', (one, title, what) => {
  expect(wokenLine([one], 'de')).toMatchObject({ title, what })
})

it('zählt mehrere Anlässe und nennt jeden', () => {
  const woken = [{ by: 'event', event: checks, number: '372' } as const, { by: 'daily', time: '08:00' } as const]
  expect(wokenLine(woken, 'en')).toEqual({
    title: '2 events received',
    what: 'Checks finished · #372, Woken daily · 08:00',
    each: ['Checks finished · #372', 'Woken daily · 08:00']
  })
})

it('beschreibt ein Abo in einer Zeile', () => {
  expect(eventLine({ event: checks, where: { number: '1' } }, 'de')).toBe(
    'Pull Request · Prüfungen beendet · Nummer: 1'
  )
  expect(eventLine({ file: 'a.md' }, 'en')).toBe('File changed · a.md')
})

it('nennt ein Abo auf Verknüpfungen mit seinen Zielen und seiner Auswahl', () => {
  const pull = { kind: 'pull-request' as const, id: '372' }
  const branch = { kind: 'branch' as const, id: 'feature/x' }
  expect(eventLine({ links: 'all', hears: [pull, branch] }, 'de')).toBe(
    'Alle Verknüpfungen · Pull Request #372 · Branch feature/x'
  )
  expect(eventLine({ links: pull, only: ['pull-requests.merged'], hears: [pull] }, 'en')).toBe(
    'Pull request #372 · Merged'
  )
})
