/** Wiederherstellung im angemeldeten Dialog bei beschädigtem oder neuerem Profil (release/08). */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { feedbackPrepareRestart } from '@src/shared/agent-api/operations/give-feedback'
import { feedback as api } from '@src/shared/contract/feedback'
import { fakePage } from '@tests/fakes/connection'
import { feedbackExamples } from '@tests/support/feedback-examples'
import { valueOf } from '../../agent-api/feedback.testutil'
import { delayScope, expired, setup } from './feedback.testutil'

const corrupt = { raw: '{', reason: 'feedback-corrupt' }
const newer = { raw: '{"version":123,"drafts":[]}', reason: 'feedback-newer' }

async function damaged({ raw, reason } = corrupt) {
  const box = setup()
  const { call, page, leave, profile } = box
  writeFileSync(profile.path, raw)
  async function open(sender = page) {
    const reply = await call(api.open, undefined, sender)
    expect(reply).toEqual({ reason, registration: expect.any(Number) })
    if (!('registration' in reply)) throw new Error('Anmeldung fehlt')
    expect(leave.registration(sender)).toBe(reply.registration)
    return { registration: reply.registration }
  }
  const dialog = await open()
  async function backup(input = dialog) {
    const offer = valueOf(await call(api.prepareRestart, input, page))
    if (offer.kind !== 'backup') throw new Error(offer.kind)
    expect(offer).toEqual({
      kind: 'backup',
      reason,
      token: expect.any(String),
      path: expect.any(String),
      source: profile.path
    })
    return offer
  }
  return { ...box, dialog, open, backup }
}

it.each([corrupt, newer])('sichert bei $reason nach Bestätigung einmalig genau am angekündigten Ort', async (file) => {
  const { page, call, dialog, backup, profile, answer } = await damaged(file)
  const { path, token } = await backup()
  expect(existsSync(path)).toBe(false)
  expect(readFileSync(profile.path, 'utf8')).toBe(file.raw)
  const input = { ...dialog, token }
  expect(await call(api.restart, input, page)).toEqual({ ok: true, value: true })
  expect(answer.mock.calls.map(([{ operation }]) => operation)).toEqual([
    'feedback.list',
    'feedback.prepare-restart',
    'feedback.restart'
  ])
  expect(readFileSync(path, 'utf8')).toBe(file.raw)
  expect(profile.open().read()).toEqual({ value: { drafts: [] } })
  expect(await call(api.restart, input, page)).toEqual(expired)
})

it('bindet die Bestätigung an Fenster und Anmeldung und verwirft sie beim Schließen', async () => {
  const { page, call, dialog, open, backup, leave, profile } = await damaged()
  const { token } = await backup()
  const other = fakePage(2)
  const there = await open(other)
  expect(await call(api.prepareRestart, dialog, other)).toEqual(expired)
  expect(await call(api.restart, { ...there, token }, other)).toEqual(expired)
  expect(await call(api.close, there, other)).toBe(true)
  expect(await call(api.close, dialog, page)).toBe(true)
  expect(leave.hasProtectedPage()).toBe(false)
  expect(await call(api.prepareRestart, dialog, page)).toEqual(expired)
  expect(await call(api.restart, { ...dialog, token }, page)).toEqual(expired)
  const fresh = await open()
  expect(await call(api.restart, { ...fresh, token }, page)).toEqual(expired)
  expect(readFileSync(profile.path, 'utf8')).toBe(corrupt.raw)
})

it('verlangt auch direkt am Tor für beide Schritte die aktuelle Anmeldung', async () => {
  const { dialog, open, answer, store } = await damaged()
  const current = await open()
  const { caller } = answer.mock.calls.at(-1)![0]
  const prepare = (input: typeof dialog) => answer({ caller, operation: 'feedback.prepare-restart', input })
  expect(await prepare(dialog)).toEqual(expired)
  const result = v.parse(feedbackPrepareRestart.output, valueOf(await prepare(current)))
  if (result.kind !== 'backup') throw new Error(result.kind)
  const restart = (input: typeof dialog) =>
    answer({ caller, operation: 'feedback.restart', input: { ...input, token: result.token } })
  expect(await restart(dialog)).toEqual(expired)
  expect(store.read()).toEqual({ reason: 'corrupt' })
  expect(await restart(current)).toEqual({ ok: true, value: true })
})

it('lässt eine überholte Vorbereitung das neue Angebot nicht verdrängen', async () => {
  const { page, call, dialog, handlers, open, backup } = await damaged()
  const release = delayScope(handlers['feedback.prepare-restart'])
  const pending = call(api.prepareRestart, dialog, page)
  const fresh = await open()
  const { token } = await backup(fresh)
  release()
  expect(await pending).toEqual({ reason: 'operation-failed' })
  expect(await call(api.restart, { ...fresh, token }, page)).toEqual({ ok: true, value: true })
})

it('verbraucht die Bestätigung selbst bei einer zwischenzeitlich geänderten Datei', async () => {
  const { page, call, dialog, profile, backup } = await damaged()
  const { token, path } = await backup()
  writeFileSync(profile.path, newer.raw)
  const input = { ...dialog, token }
  expect(await call(api.restart, input, page)).toEqual({ reason: 'feedback-changed' })
  expect(await call(api.restart, input, page)).toEqual(expired)
  expect(readFileSync(profile.path, 'utf8')).toBe(newer.raw)
  expect(existsSync(path)).toBe(false)
})

it('zeigt bei einem Verweis nur den Pfad zum manuellen Verschieben und erteilt keine Freigabe', async () => {
  const { page, call, dialog, store, profile } = await damaged()
  const manual = { kind: 'move', path: profile.path } as const
  vi.spyOn(store, 'prepareRestart').mockReturnValueOnce({ value: manual })
  expect(await call(api.prepareRestart, dialog, page)).toStrictEqual({ ok: true, value: manual })
  const { token } = feedbackExamples['feedback.restart']
  expect(await call(api.restart, { ...dialog, token }, page)).toEqual(expired)
  expect(readFileSync(profile.path, 'utf8')).toBe(corrupt.raw)
})

it('lehnt zusätzliche Pfade und gemischte Angebote im strengen Vertrag ab', async () => {
  const { page, call, dialog, answer, profile } = await damaged()
  const { token } = feedbackExamples['feedback.restart']
  const extra = { ...dialog, path: profile.path }
  answer.mockClear()
  await expect(call(api.prepareRestart, extra, page)).rejects.toThrow()
  await expect(call(api.restart, { ...extra, token }, page)).rejects.toThrow()
  expect(answer).not.toHaveBeenCalled()
  const { output } = feedbackPrepareRestart
  expect(v.is(output, { kind: 'move', path: profile.path, token })).toBe(false)
  const data = { kind: 'backup', path: 'Sicherung', reason: corrupt.reason }
  expect(v.is(output, { ...data, token })).toBe(false)
  expect(v.is(output, { ...data, source: profile.path })).toBe(false)
  expect(v.is(output, { ...data, source: profile.path, reason: newer.reason, token, raw: newer.raw })).toBe(false)
})
