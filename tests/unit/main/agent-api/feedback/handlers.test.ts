/** Vom echten Tor bis zum Profil und dem Ersatz für GitHub (release/08). */
import { writeFileSync } from 'node:fs'
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { feedbackPrepareRestart, feedbackReconcile, feedbackSave } from '@src/shared/agent-api/operations/give-feedback'
import { refOf } from '@src/shared/feedback'
import { feedbackExamples } from '@tests/support/feedback-examples'
import { attemptedAt, choose, matches, reviewOf } from '../feedback-service.testutil'
import { issue, post, valueOf } from '../feedback.testutil'
import { atGate, home, project } from './window-access.testutil'

it.each([home, project])('bindet die Vorschau an das Fenster $window und verbraucht sie beim Klick', async (window) => {
  const { ask, github, consent, read } = atGate()
  const input = await consent(window)
  const other = window.window === home.window ? project : home
  expect(await ask(other, 'feedback.publish', input)).toEqual({ reason: 'expired' })
  expect(await ask(window, 'feedback.publish', { ...input, title: 'Anders' })).toMatchObject({
    reason: 'invalid-input'
  })
  expect(github.create).not.toHaveBeenCalled()
  expect(await ask(window, 'feedback.publish', input)).toMatchObject({
    ok: true,
    value: { draft: { status: { kind: 'published', post, issue } } }
  })
  expect(read().status).toEqual({ kind: 'published', post, issue })
  expect(await ask(window, 'feedback.publish', input)).toEqual({ reason: 'expired' })
  expect(github.create).toHaveBeenCalledExactlyOnceWith(post, expect.any(AbortSignal))
})

async function offeredChoice() {
  const { ask, github, consent, read } = atGate()
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  expect(await ask(project, 'feedback.publish', await consent(project))).toEqual({ reason: 'unclear' })
  const attempt = read()
  expect(attempt.status).toEqual({ kind: 'unclear', post, attemptedAt })
  expect(github.find).not.toHaveBeenCalled()
  github.find.mockResolvedValue(matches(issue))
  const result = await ask(home, 'feedback.reconcile', refOf(attempt))
  expect(result).toEqual({ ok: true, value: { draft: attempt, review: reviewOf() } })
  expect(github.find).toHaveBeenCalledExactlyOnceWith(post, attemptedAt, expect.any(AbortSignal))
  const { review } = v.parse(feedbackReconcile.output, valueOf(result))
  const choice = choose(attempt, review!, issue.number)
  return { ask, github, read, attempt, choice }
}

it('ordnet den exakten Treffer erst nach Bestätigung im selben Fenster und erneuter Suche zu', async () => {
  const { ask, github, read, attempt, choice } = await offeredChoice()
  expect(await ask(project, 'feedback.reconcile', choice)).toEqual({ reason: 'expired' })
  const changed = { ...choice, revision: choice.revision + 1 }
  expect(await ask(home, 'feedback.reconcile', changed)).toEqual({ reason: 'expired' })
  expect(github.find).toHaveBeenCalledOnce()
  expect(read()).toEqual(attempt)
  expect(await ask(home, 'feedback.reconcile', choice)).toMatchObject({
    ok: true,
    value: { draft: { status: { kind: 'published', post, issue } } }
  })
  expect(read().status).toEqual({ kind: 'published', post, issue })
  expect(await ask(home, 'feedback.reconcile', choice)).toEqual({ reason: 'expired' })
  expect(github.find).toHaveBeenCalledTimes(2)
  expect(github.find).toHaveBeenLastCalledWith(post, attemptedAt, expect.any(AbortSignal))
  expect(github.create).toHaveBeenCalledOnce()
})

it('lässt den Versand unklar, wenn die bestätigte Suche das Issue nicht mehr findet', async () => {
  const { ask, github, read, attempt, choice } = await offeredChoice()
  github.find.mockResolvedValueOnce(matches())
  expect(await ask(home, 'feedback.reconcile', choice)).toEqual({ reason: 'feedback-changed' })
  expect(read()).toEqual(attempt)
  expect(github.find).toHaveBeenCalledTimes(2)
  expect(github.create).toHaveBeenCalledOnce()
})

it.each([home, project])('speichert, listet, liest und löscht einen Entwurf im Fenster $window', async (window) => {
  const { ask, service, draft } = atGate()
  const input = feedbackExamples['feedback.save']
  service.beginInput(window.window, input.registration)
  const saved = v.parse(feedbackSave.output, valueOf(await ask(window, 'feedback.save', input)))
  expect(saved.fields).toEqual(input.edit.fields)
  const ref = refOf(saved)
  expect(valueOf(await ask(window, 'feedback.list', {}))).toContainEqual(expect.objectContaining(ref))
  expect(await ask(window, 'feedback.read', { id: ref.id })).toEqual({ ok: true, value: { draft: saved } })
  expect(await ask(window, 'feedback.remove', { ref })).toEqual({ ok: true, value: true })
  expect(await ask(window, 'feedback.read', { id: ref.id })).toEqual({ reason: 'feedback-missing' })
  expect(valueOf(await ask(window, 'feedback.list', {}))).toMatchObject([refOf(draft)])
})

it.each([home, project])('verlangt zum Neuanfang die Bestätigung desselben Fensters $window', async (window) => {
  const { ask, path, service } = atGate()
  writeFileSync(path, '{')
  const input = feedbackExamples['feedback.prepare-restart']
  service.beginInput(window.window, input.registration)
  const result = await ask(window, 'feedback.prepare-restart', input)
  const offer = v.parse(feedbackPrepareRestart.output, valueOf(result))
  if (offer.kind !== 'backup') throw new Error(offer.kind)
  const { token, reason } = offer
  expect(reason).toBe('feedback-corrupt')
  const other = window.window === home.window ? project : home
  service.beginInput(other.window, input.registration)
  expect(await ask(other, 'feedback.restart', { ...input, token })).toEqual({ reason: 'expired' })
  expect(await ask(window, 'feedback.list', {})).toEqual({ reason: 'feedback-corrupt' })
  expect(await ask(window, 'feedback.restart', { ...input, token })).toEqual({ ok: true, value: true })
  expect(await ask(window, 'feedback.list', {})).toEqual({ ok: true, value: [] })
})

it('verwirft beim Anmeldewechsel sowohl das alte Sicherungsangebot als auch den Zugriff darauf', async () => {
  const { ask, path, service } = atGate()
  writeFileSync(path, '{')
  const before = { registration: 5 }
  const after = { registration: 6 }
  service.beginInput(home.window, before.registration)
  const offer = v.parse(feedbackPrepareRestart.output, valueOf(await ask(home, 'feedback.prepare-restart', before)))
  if (offer.kind !== 'backup') throw new Error(offer.kind)
  service.beginInput(home.window, after.registration)
  const restart = (input: typeof after) => ask(home, 'feedback.restart', { ...input, token: offer.token })
  expect(await restart(after)).toEqual({ reason: 'expired' })
  expect(await restart(before)).toEqual({ reason: 'expired' })
  expect(await ask(home, 'feedback.prepare-restart', before)).toEqual({ reason: 'expired' })
  expect(await ask(home, 'feedback.list', {})).toEqual({ reason: 'feedback-corrupt' })
  service.forget(home.window)
  expect(await ask(home, 'feedback.prepare-restart', after)).toEqual({ reason: 'expired' })
})

it('erlaubt einen fremden wortgleichen Treffer ohne Namen nur zum Nachsehen', async () => {
  const { ask, github, consent, read } = atGate()
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  expect(await ask(home, 'feedback.publish', await consent(home))).toEqual({ reason: 'unclear' })
  const attempt = read()
  const candidate = { ...issue, createdAt: attemptedAt - 1000, own: false, exact: true }
  github.find.mockResolvedValue({ ...matches(), candidates: [candidate] })
  const result = await ask(home, 'feedback.reconcile', refOf(attempt))
  const { review } = v.parse(feedbackReconcile.output, valueOf(result))
  expect(review?.candidates).toStrictEqual([{ ...candidate, assigned: false }])
  expect(await ask(home, 'feedback.reconcile', choose(attempt, review!, issue.number))).toEqual({ reason: 'expired' })
  expect(github.find).toHaveBeenCalledOnce()
  expect(github.create).toHaveBeenCalledOnce()
  expect(read()).toStrictEqual(attempt)
})
