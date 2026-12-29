/** Vom Fenster ohne Ordner über den Router und das Tor bis zum Profil (release/08). */
import { writeFileSync } from 'node:fs'
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { createAgentApiGate, createFeedbackService } from '@src/main/agent-api'
import { feedbackHandlers } from '@src/main/agent-api/feedback/handlers'
import { routeFeedback } from '@src/main/ipc/routes/feedback'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { FeedbackGitHub } from '@src/main/ports/feedback-github'
import { createLeave } from '@src/main/windows'
import { feedbackPreview, feedbackPublish, feedbackReconcile } from '@src/shared/agent-api/operations/give-feedback'
import { feedback as api, type FeedbackSave } from '@src/shared/contract/feedback'
import { refOf } from '@src/shared/feedback'
import { fakePage } from '@tests/fakes/connection'
import { deferred } from '@tests/support/deferred'
import { routeHarness } from '@tests/support/route-harness'
import { author, feedbackProfile, fields, issue, post, valueOf } from '../../agent-api/feedback.testutil'

const closed = { reason: 'feedback-closed' }

function setup(profile = feedbackProfile(), store = profile.open()) {
  const github = {
    account: vi.fn<FeedbackGitHub['account']>().mockResolvedValue({ value: author }),
    create: vi.fn<FeedbackGitHub['create']>().mockResolvedValue({ value: issue }),
    find: vi.fn<FeedbackGitHub['find']>().mockResolvedValue({ value: issue })
  }
  const feedback = createFeedbackService({
    github,
    store,
    text: ({ title, description }) => ({ title, body: description })
  })
  const { forWindow: gate } = createAgentApiGate({
    operations: [feedbackPreview, feedbackPublish, feedbackReconcile] as const,
    handlers: feedbackHandlers({ feedback }),
    access: { check: vi.fn() }
  })
  const { scopeOf, endScopeOf } = createConnectionScopes(vi.fn())
  const leave = createLeave()
  const page = fakePage(1)
  const registry = { environmentOf: () => undefined }
  const quitting = vi.fn(() => false)
  const leavingPage = vi.fn(() => false)
  const appFiles = { info: () => ({ version: '1.0.0', packaged: true, runtime: '1' }) }
  const { call, send } = routeHarness((router) =>
    routeFeedback(router, { feedback, leave, quitting, appFiles }, { gate, registry, scopeOf }, { leavingPage })
  )
  async function begin() {
    const { registration } = valueOf(await call(api.open, undefined, page))
    const draft = valueOf(await call(api.save, { registration, sequence: 1, edit: { fields } }, page))
    return { registration, ref: refOf(draft) }
  }
  return { github, page, leave, endScopeOf, call, send, quitting, leavingPage, begin, profile }
}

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

it('öffnet bei Neuladen, Beenden oder einem beschädigten Profil keinen ungeschützten Editor', async () => {
  const { page, leave, call, quitting, leavingPage, profile } = setup()
  quitting.mockReturnValueOnce(true)
  expect(await call(api.open, undefined, page)).toEqual(closed)
  leavingPage.mockReturnValueOnce(true)
  expect(await call(api.open, undefined, page)).toEqual(closed)
  writeFileSync(profile.path, '{')
  expect(await call(api.open, undefined, page)).toEqual({ reason: 'feedback-corrupt' })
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
  const { page, call, profile, endScopeOf } = setup()
  const { registration } = valueOf(await call(api.open, undefined, page))
  const pending = ['A', 'Ab', 'Abc'].map((title, i) => {
    const edit = { ref: i ? { after: i } : undefined, fields: { ...fields, title } }
    return call(api.save, { registration, sequence: i + 1, edit }, page)
  })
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

it('begrenzt eine Anmeldung auf ihr Fenster und verweigert späte Eingaben, Löschungen und Abmeldungen', async () => {
  const { page, leave, call, begin } = setup()
  const { registration, ref } = await begin()
  const other = fakePage(2)
  const fresh = valueOf(await call(api.open, undefined, other))
  expect(await call(api.read, { registration, id: ref.id }, other)).toEqual(closed)
  expect(await call(api.close, { registration }, other)).toBe(false)
  const current = valueOf(await call(api.open, undefined, page))
  expect(await call(api.save, { registration, sequence: 1, edit: { fields } }, page)).toEqual(closed)
  expect(await call(api.remove, { registration, ref }, page)).toEqual(closed)
  expect(await call(api.close, { registration }, page)).toBe(false)
  expect(leave.registration(page)).toBe(current.registration)
  expect(leave.registration(other)).toBe(fresh.registration)
  const edit = { ref, fields: { ...fields, title: 'Anders' } }
  const updated = valueOf(await call(api.save, { registration: fresh.registration, sequence: 1, edit }, other))
  expect(
    await call(api.save, { registration: current.registration, sequence: 1, edit: { ref, fields } }, page)
  ).toEqual({
    reason: 'feedback-changed'
  })
  expect(await call(api.read, { registration: current.registration, id: ref.id }, page)).toEqual({ value: updated })
})

it.each(['Schließen', 'Neuladen'])(
  'verwirft nach %s auch bei der gleichen Fensterkennung die frühere Zustimmung',
  async (how) => {
    const { page, leave, call, github, begin, endScopeOf } = setup()
    const { registration, ref } = await begin()
    const { token } = valueOf(await call(api.preview, ref, page))
    if (how === 'Neuladen') endScopeOf(page, 'reload')
    else expect(await call(api.close, { registration }, page)).toBe(true)
    expect(leave.hasProtectedPage()).toBe(false)
    expect(await call(api.preview, ref, page)).toEqual({ reason: 'expired' })
    valueOf(await call(api.open, undefined, page))
    expect(await call(api.publish, { ...ref, token }, page)).toEqual({ reason: 'expired' })
    expect(github.create).not.toHaveBeenCalled()
    expect(github.account).toHaveBeenCalledOnce()
  }
)

it('bricht die Kontoabfrage beim Schließen ab und behält die neuere Vorschau', async () => {
  const { page, call, github, begin } = setup()
  const { registration, ref } = await begin()
  const waiting = deferred<{ value: typeof author }>()
  const started = deferred<AbortSignal | undefined>()
  github.account.mockImplementationOnce((signal) => {
    started.resolve(signal)
    return waiting.promise
  })
  const pending = call(api.preview, ref, page)
  const signal = await started.promise
  expect(await call(api.close, { registration }, page)).toBe(true)
  expect(signal?.aborted).toBe(true)
  valueOf(await call(api.open, undefined, page))
  const preview = valueOf(await call(api.preview, ref, page))
  waiting.resolve({ value: author })
  expect(await pending).toHaveProperty('reason')
  expect(preview.post).toEqual(post)
  expect(github.create).not.toHaveBeenCalled()
  expect(await call(api.publish, { ...ref, token: preview.token }, page)).toMatchObject({
    value: { draft: { status: { kind: 'published', issue } } }
  })
  expect(github.create).toHaveBeenCalledExactlyOnceWith(post, expect.any(AbortSignal))
})

it('sucht nach verlorener Antwort erst auf Wunsch und sendet weder beim Öffnen noch beim Abgleich erneut', async () => {
  const { page, call, github, begin, endScopeOf } = setup()
  const { ref } = await begin()
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  const { token } = valueOf(await call(api.preview, ref, page))
  expect(await call(api.publish, { ...ref, token }, page)).toEqual({ reason: 'unclear' })
  endScopeOf(page, 'reload')
  const { drafts } = valueOf(await call(api.open, undefined, page))
  expect(drafts[0]).toMatchObject({ id: ref.id, state: 'unclear' })
  expect(github.find).not.toHaveBeenCalled()
  expect(await call(api.reconcile, refOf(drafts[0]), page)).toMatchObject({
    value: { draft: { status: { kind: 'published', issue } } }
  })
  expect(github.find).toHaveBeenCalledExactlyOnceWith(post, expect.any(AbortSignal))
  expect(github.create).toHaveBeenCalledOnce()
})
