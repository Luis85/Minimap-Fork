/**
 * Eigenschaften der Eingaben an einer Akte (REL-154) über zufällige Folgen aus Tippen, Änderung von außen, Wahl und
 * Speichern: Überschrieben wird nur, was der Nutzer vor sich hatte, und Getipptes bleibt. Fester `seed`.
 */
import * as fc from 'fast-check'
import { expect, it } from 'vitest'
import {
  conflictOf,
  editedValue,
  openedEdits,
  recordValue,
  sameValue,
  withInput,
  withoutSent,
  type PrEdits,
  type PrField
} from '@src/renderer/src/pull-requests/edits'
import type { PullRequest } from '@src/shared/pull-requests'

const initial: PullRequest = {
  ...{ id: 'csv', title: 'a', description: 'a', tickets: ['a'], blockers: ['a'], base: 'a', branch: 'csv' },
  ...{ stage: 'design', assignees: [], worktree: null, contextId: null, platform: null, merged: false, closed: false },
  ...{ notes: [], favorite: false, approval: null, local: true }
}
const text = fc.constantFrom('', 'a', 'b', 'c', 'a ', 'a\nb', 'b\na', ' b\n', 'a\r\nb')
const field = fc.constantFrom<PrField>('title', 'description', 'tickets', 'blockers', 'base')
const step = fc.oneof(
  fc.record({ kind: fc.constantFrom('type', 'outside'), field, text }),
  fc.record({ kind: fc.constantFrom('keep', 'take', 'save'), field, text: fc.constant('') })
)
const listed = (name: PrField) => name === 'tickets' || name === 'blockers'
const stored = (name: PrField, value: string) => ({ [name]: listed(name) ? value.split('\n').filter(Boolean) : value })

function run(steps: readonly { kind: string; field: PrField; text: string }[]) {
  let pr = initial
  let edits: PrEdits = {}
  /** Je Feld, was es zuletzt aus der Akte zeigte, und was der Nutzer zuletzt tippte. */
  const seen = new Map<PrField, string>()
  const typed = new Map<PrField, string>()
  const look = () => {
    for (const name of ['title', 'description', 'tickets', 'blockers', 'base'] as const)
      if (editedValue(edits, name, pr) === recordValue(pr, name)) seen.set(name, recordValue(pr, name))
  }
  const actions: Record<string, (name: PrField, value: string) => void> = {
    type(name, value) {
      edits = withInput(edits, name, value, pr)
      typed.set(name, value)
    },
    outside: (name, value) => (pr = { ...pr, ...stored(name, value) }),
    keep(name) {
      const conflict = conflictOf(edits, name, pr)
      if (!conflict) return
      edits = { ...edits, [name]: { from: conflict.other, to: conflict.own } }
      seen.set(name, conflict.other)
    },
    take(name) {
      if (!conflictOf(edits, name, pr)) return
      const { [name]: _own, ...others } = edits
      edits = others
      typed.delete(name)
    },
    save(name) {
      const today = recordValue(pr, name)
      const next = editedValue(edits, name, pr)
      if (conflictOf(edits, name, pr)) return
      if (!sameValue(name, next, today)) expect(sameValue(name, seen.get(name) ?? '', today)).toBe(true)
      const sent = edits[name]
      pr = { ...pr, ...stored(name, next) }
      edits = withoutSent(edits, sent ? { [name]: sent } : {})
      typed.delete(name)
    }
  }
  look()
  for (const { kind, field: name, text: value } of steps) {
    actions[kind]!(name, value)
    const own = typed.get(name)
    const edit = edits[name]
    // Getipptes steht im Feld, solange es etwas ändert.
    if (own !== undefined && edit && !sameValue(name, edit.from, own)) expect(editedValue(edits, name, pr)).toBe(own)
    look()
  }
}

it('überschreibt nie einen Wert, den der Nutzer nicht vor sich hatte, und behält das Getippte', async () => {
  await fc.assert(
    fc.property(fc.array(step, { maxLength: 30 }), (steps) => run(steps)),
    { seed: 154, numRuns: 3000 }
  )
})

const formFields = ['title', 'description', 'tickets'] as const
const formStep = fc.record({
  kind: fc.constantFrom('type', 'outside', 'keep', 'take', 'save'),
  field: fc.constantFrom(...formFields),
  text: fc.constantFrom('a', 'b', 'c', 'a ', 'b\nc')
})

/** Dieselben Schritte im offenen Formular gegen ein Modell: der Wert, dem der Nutzer zuletzt zugestimmt hat, und seiner. */
function runForm(steps: readonly { kind: string; field: (typeof formFields)[number]; text: string }[]) {
  let pr = initial
  let edits: PrEdits = openedEdits(pr, formFields)
  const agreed = { title: 'a', description: 'a', tickets: 'a' }
  const own = { ...agreed }
  const plain = (name: PrField) => recordValue(pr, name).trim()
  const asks = (name: (typeof formFields)[number]) => plain(name) !== agreed[name] && plain(name) !== own[name].trim()
  const actions: Record<string, (name: (typeof formFields)[number], value: string) => void> = {
    type(name, value) {
      edits = withInput(edits, name, value, pr)
      own[name] = value
    },
    outside: (name, value) => (pr = { ...pr, ...stored(name, value.trim()) }),
    keep(name) {
      if (!asks(name)) return
      edits = { ...edits, [name]: { ...edits[name]!, from: recordValue(pr, name) } }
      agreed[name] = plain(name)
    },
    take(name) {
      if (!asks(name)) return
      edits = { ...edits, ...openedEdits(pr, [name]) }
      agreed[name] = own[name] = plain(name)
    },
    save() {
      if (formFields.some(asks)) return
      const sent = edits
      for (const name of formFields) {
        pr = { ...pr, ...stored(name, editedValue(edits, name, pr).trim()) }
        agreed[name] = own[name].trim()
        expect(plain(name)).toBe(agreed[name])
      }
      edits = withoutSent(edits, sent)
    }
  }
  for (const { kind, field: name, text: value } of steps) {
    actions[kind]!(name, value)
    for (const each of formFields) {
      expect(conflictOf(edits, each, pr) !== undefined).toBe(asks(each))
      expect(editedValue(edits, each, pr).trim()).toBe(own[each].trim())
    }
  }
}

it('fragt im offenen Formular nach jeder fremden Änderung, sonst nie, und behält das Getippte', async () => {
  await fc.assert(
    fc.property(fc.array(formStep, { maxLength: 30 }), (steps) => runForm(steps)),
    { seed: 35, numRuns: 3000 }
  )
})

const row = '- `a/issues/1.md`'
const added = '- `a/issues/2.md`'
const listedText = 'Einleitung\n\n## Tickets\n\n' + row
const code = 'Beispiel\n\n```\n## Tickets\n\n' + row + '\n```\n\n'

it.each([
  ['das erste Ticket', 'Einleitung', listedText],
  ['eine zusätzliche Zeile', listedText, listedText + '\n' + added],
  ['die reine Liste bei Windows-Umbrüchen', listedText.replaceAll('\n', '\r\n'), listedText + '\n' + added]
])('fragt nur beim Feld Tickets für %s', (_what, before, after) => {
  expect(sameValue('description', before, after)).toBe(true)
})

it.each([
  ['Beispiel vor der Liste', code + listedText, code.replace(row, added) + listedText],
  ['Leerzeile vor der Liste', listedText, listedText.replace(row, '\n' + row)],
  ['doppelte Nennung', listedText, listedText + '\n' + row],
  ['verschobene Erläuterung', listedText + '\n  Notiz', listedText + '\n' + added + '\n  Notiz']
])('fragt zur Beschreibung bei einer Änderung neben den Ticketpfaden: %s', (_what, before, after) => {
  expect(sameValue('description', before, after)).toBe(false)
})

it('erkennt die fremde Wiederherstellung des alten Textes nach der eigenen Abwahl', () => {
  const title = 'CSV'
  const description = listedText + ' zuerst'
  const pr = { ...initial, title, description, tickets: ['a/issues/1.md'] }
  const sent = withInput(openedEdits(pr, formFields), 'tickets', '', pr)
  const own = withInput(sent, 'description', 'Weiter', pr)
  const after = withoutSent(own, sent, { kind: 'edit', id: 'csv', title, description, tickets: [] })
  expect(conflictOf(after, 'description', pr)).toEqual({
    base: 'Einleitung\n\n## Tickets\n\n- `1.md` zuerst',
    own: 'Weiter',
    other: description
  })
})
