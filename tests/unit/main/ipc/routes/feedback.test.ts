/** Entwürfe im Fenster ohne Ordner und die Reihenfolge der Eingaben (release/08). */
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { feedback as api, type FeedbackSave } from '@src/shared/contract/feedback'
import { refOf } from '@src/shared/feedback'
import { fakePage } from '@tests/fakes/connection'
import { feedbackProfile, fields, valueOf } from '../../agent-api/feedback.testutil'
import { closed, setup } from './feedback.testutil'

async function editorWithStorageFailure() {
  const profile = feedbackProfile()
  const store = profile.open()
  const change = vi.spyOn(store, 'change')
  const { call, page } = setup(profile, store)
  const { registration } = valueOf(await call(api.open, undefined, page))
  const save = (sequence: number, title: string, ref?: FeedbackSave['edit']['ref']) =>
    call(api.save, { registration, sequence, edit: { ref, fields: { ...fields, title } } }, page)
  return { call, page, registration, save, change, profile }
}

async function onlyDraftAfterRestart(profile: ReturnType<typeof feedbackProfile>) {
  const { call, page } = setup(profile)
  const { registration, drafts } = valueOf(await call(api.open, undefined, page))
  expect(drafts).toHaveLength(1)
  return valueOf(await call(api.read, { registration, id: drafts[0]!.id }, page))
}

it('sichert schon die erste Eingabe, schützt vor dem Schließen und liest nach einem Neustart weiter', async () => {
  const { page, leave, call, profile, github } = setup()
  const { registration, drafts } = valueOf(await call(api.open, undefined, page))
  expect(drafts).toEqual([])
  expect(leave.registration(page)).toBe(registration)
  const edit = { fields: { ...fields, title: 'R', description: '' } }
  const draft = valueOf(await call(api.save, { registration, sequence: 1, edit }, page))
  expect(await call(api.close, { registration }, page)).toBe(true)
  expect(leave.hasProtectedPage()).toBe(false)
  expect(github.account).not.toHaveBeenCalled()

  const fresh = setup(profile)
  const opened = valueOf(await fresh.call(api.open, undefined, fresh.page))
  expect(opened.version).toBe('1.0.0')
  const here = { registration: opened.registration }
  expect(opened.drafts).toEqual([{ ...refOf(draft), updatedAt: draft.updatedAt, title: 'R', state: 'draft' }])
  expect(await fresh.call(api.read, { ...here, id: draft.id }, fresh.page)).toEqual({ value: draft })
  expect(await fresh.call(api.remove, { ...here, ref: refOf(draft) }, fresh.page)).toEqual({ value: true })
  expect(await fresh.call(api.list, here, fresh.page)).toEqual({ value: [] })
})

it('öffnet bei Neuladen, Beenden oder geschlossener Seite keinen Editor', async () => {
  const { page, leave, call, quitting, leavingPage } = setup()
  quitting.mockReturnValueOnce(true)
  expect(await call(api.open, undefined, page)).toEqual(closed)
  leavingPage.mockReturnValueOnce(true)
  expect(await call(api.open, undefined, page)).toEqual(closed)
  page.close()
  expect(await call(api.open, undefined, page)).toEqual(closed)
  expect(leave.hasProtectedPage()).toBe(false)
})

it('entfernt zusätzliche Felder der Anfrage vor dem Speichern und Abmelden', async () => {
  const { page, leave, call } = setup()
  const opened = valueOf(await call(api.open, undefined, page))
  const edit = { fields: { ...fields, folder: 'privat' }, status: 'published' }
  const draft = valueOf(await call(api.save, { ...opened, sequence: 1, edit }, page))
  expect(draft.fields).toEqual(fields)
  expect(draft.status).toEqual({ kind: 'draft' })
  expect(await call(api.close, opened, page)).toBe(true)
  expect(leave.hasProtectedPage()).toBe(false)
})

it('begrenzt Texte im Fenstervertrag und lässt lange Rückmeldungen zu', () => {
  const accepted = (patch: Partial<typeof fields>) =>
    v.safeParse(api.save.input, { registration: 1, sequence: 1, edit: { fields: { ...fields, ...patch } } }).success
  expect(accepted({ description: 'ü'.repeat(20_000), steps: 'ö'.repeat(20_000) })).toBe(true)
  for (const [field, length] of Object.entries({ title: 256, description: 65_536, steps: 65_536 })) {
    expect(accepted({ [field]: 'x'.repeat(length) })).toBe(true)
    expect(accepted({ [field]: 'x'.repeat(length + 1) })).toBe(false)
  }
})

it('wendet dieselbe erste Eingabe nur einmal an und ignoriert alte Eingaben', async () => {
  const { page, call } = setup()
  const { registration } = valueOf(await call(api.open, undefined, page))
  const first = { registration, sequence: 1, edit: { fields } }
  const original = valueOf(await call(api.save, first, page))
  expect(await call(api.save, first, page)).toEqual({ reason: 'feedback-changed' })
  expect(valueOf(await call(api.list, { registration }, page))).toEqual([
    expect.objectContaining({ id: original.id, revision: original.revision })
  ])
})

it('entwertet bei jeder neuen Eingabe auch die letzte stille Prüfung des Fensters', async () => {
  const { page, leave, call, begin } = setup()
  const { registration, ref } = await begin()
  const initial = leave.inputRevisions()
  const edit = { ref, fields: { ...fields, title: 'Neuer Stand' } }
  valueOf(await call(api.save, { registration, sequence: 2, edit }, page))
  expect(leave.inputRevisions()).not.toEqual(initial)
})

it('entwertet ohne Speichern nur die Prüfung der aktuellen Anmeldung auf der offenen Seite', async () => {
  const { page, leave, call, send } = setup()
  const other = fakePage(2)
  const previous = valueOf(await call(api.open, undefined, page))
  const { registration } = valueOf(await call(api.open, undefined, page))
  const { registration: otherRegistration } = valueOf(await call(api.open, undefined, other))
  const initial = leave.inputRevisions()
  const changed = vi.spyOn(leave, 'changed')

  send(api.changed, { registration }, other)
  send(api.changed, { registration: previous.registration }, page)
  other.close()
  send(api.changed, { registration: otherRegistration }, other)
  expect(changed).not.toHaveBeenCalled()
  expect(leave.inputRevisions()).toEqual(initial)

  expect(v.parse(api.changed.input, { registration, ...fields })).toEqual({ registration })
  send(api.changed, { registration }, page)
  expect(leave.inputRevisions()).not.toEqual(initial)
  expect(await call(api.list, { registration }, page)).toEqual({ value: [] })
})

it('bezieht eine späte Folgeeingabe des ersten Entwurfs niemals auf den zweiten', async () => {
  const { page, call, begin } = setup()
  const { registration } = await begin()
  const other = { fields: { ...fields, title: 'Zweiter Entwurf' } }
  const second = valueOf(await call(api.save, { registration, sequence: 2, edit: other }, page))
  const edit = { ref: { after: 1 }, fields }
  expect(await call(api.save, { registration, sequence: 3, edit }, page)).toEqual({ reason: 'feedback-changed' })
  expect(await call(api.read, { registration, id: second.id }, page)).toEqual({ value: second })
})

it('sichert drei Eingaben schon vor der ersten Antwort und übersteht das Ende der Seite', async () => {
  const { page, call, profile, endScopeOf, store, answer } = setup()
  const { registration } = valueOf(await call(api.open, undefined, page))
  const pending = ['A', 'Ab', 'Abc'].map((title, i) => {
    const edit = { ref: i ? { after: i } : undefined, fields: { ...fields, title } }
    return call(api.save, { registration, sequence: i + 1, edit }, page)
  })
  expect(store.read()).toMatchObject({ value: { drafts: [{ revision: 3, fields: { title: 'Abc' } }] } })
  expect(answer.mock.calls.map(([request]) => request.operation)).toEqual([
    'feedback.list',
    'feedback.save',
    'feedback.save',
    'feedback.save'
  ])
  endScopeOf(page)
  const fresh = setup(profile)
  const { drafts } = valueOf(await fresh.call(api.open, undefined, fresh.page))
  expect(drafts).toEqual([expect.objectContaining({ title: 'Abc' })])
  const written = (await Promise.all(pending)).map((answer) => valueOf(answer))
  expect(written.map((row) => row.fields.title)).toEqual(['A', 'Ab', 'Abc'])
  expect(written.every((row) => row.id === drafts[0]!.id)).toBe(true)
  expect(refOf(written[2]!)).toEqual(refOf(drafts[0]!))
})

it.each(['Folgenummer', 'Revisionsnummer'] as const)(
  'sichert nach vorübergehendem Schreibfehler auf derselben versuchten Fassung (%s)',
  async (source) => {
    const { call, page, registration, save, change, profile } = await editorWithStorageFailure()
    const a = valueOf(await save(1, 'A'))
    change.mockReturnValueOnce('unavailable')
    const ref = source === 'Folgenummer' ? { after: 1 } : refOf(a)
    expect(await save(2, 'AB', ref)).toEqual({ reason: 'feedback-storage' })
    expect(await call(api.read, { registration, id: a.id }, page)).toEqual({ value: a })

    const abc = valueOf(await save(3, 'ABC', { after: 2 }))
    expect(abc).toMatchObject({ id: a.id, revision: a.revision + 1, fields: { title: 'ABC' } })
    expect(await onlyDraftAfterRestart(profile)).toEqual(abc)
  }
)

it('legt nach vorübergehendem Schreibfehler bei der ersten Eingabe mit der direkten Folge genau einen Entwurf an', async () => {
  const { call, page, registration, save, change, profile } = await editorWithStorageFailure()
  change.mockReturnValueOnce('unavailable')
  expect(await save(1, 'A')).toEqual({ reason: 'feedback-storage' })
  expect(await call(api.list, { registration }, page)).toEqual({ value: [] })

  const ab = valueOf(await save(2, 'AB', { after: 1 }))
  expect(ab).toMatchObject({ revision: 1, fields: { title: 'AB' } })
  expect(await onlyDraftAfterRestart(profile)).toEqual(ab)
})

it('schützt nach vorübergehendem Schreibfehler die fremde Fassung und beendet die Folge nach dem Konflikt', async () => {
  const { call, save, change, profile } = await editorWithStorageFailure()
  const a = valueOf(await save(1, 'A'))
  const ref = refOf(a)
  change.mockReturnValueOnce('unavailable')
  expect(await save(2, 'AB', ref)).toEqual({ reason: 'feedback-storage' })

  const other = fakePage(2)
  const { registration } = valueOf(await call(api.open, undefined, other))
  const edit = { ref, fields: { ...fields, title: 'Nebenan' } }
  const foreign = valueOf(await call(api.save, { registration, sequence: 1, edit }, other))
  expect(await save(3, 'ABC', { after: 2 })).toEqual({ reason: 'feedback-changed' })
  change.mockClear()
  expect(await save(4, 'ABCD', { after: 3 })).toEqual({ reason: 'feedback-changed' })
  expect(change).not.toHaveBeenCalled()
  expect(await onlyDraftAfterRestart(profile)).toEqual(foreign)
})

it('setzt nach einem Konflikt keine weitere Eingabe auf der Fassung des anderen Fensters fort', async () => {
  const { page, call, begin } = setup()
  const { registration, ref } = await begin()
  const other = fakePage(2)
  const fresh = valueOf(await call(api.open, undefined, other))
  const edit = { ref, fields: { ...fields, title: 'Nebenan' } }
  const updated = valueOf(await call(api.save, { registration: fresh.registration, sequence: 1, edit }, other))
  for (const sequence of [2, 3]) {
    const input = { registration, sequence, edit: { ref: { after: sequence - 1 }, fields } }
    expect(await call(api.save, input, page)).toEqual({ reason: 'feedback-changed' })
  }
  expect(await call(api.read, { registration, id: ref.id }, page)).toEqual({ value: updated })
})

it('rät bei fehlender Eingabe oder neuer Anmeldung keine Folgerevision', async () => {
  const { page, call, begin } = setup()
  const { registration, ref } = await begin()
  const edit = { ref: { after: 1 }, fields }
  for (const sequence of [3, 2, 4])
    expect(await call(api.save, { registration, sequence, edit }, page)).toEqual({ reason: 'feedback-changed' })
  const fresh = valueOf(await call(api.open, undefined, page))
  expect(await call(api.save, { registration: fresh.registration, sequence: 1, edit }, page)).toEqual({
    reason: 'feedback-changed'
  })
  expect(fresh.drafts).toEqual([expect.objectContaining(ref)])
  const saved = valueOf(
    await call(
      api.save,
      { registration: fresh.registration, sequence: 2, edit: { ref, fields: { ...fields, title: 'Neue Eingabe' } } },
      page
    )
  )
  expect(saved).toMatchObject({ id: ref.id, fields: { title: 'Neue Eingabe' } })
})
