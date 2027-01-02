/** Eine Rückfrage zum Beiseitelegen gilt einmal und nur im anfragenden Fenster. */
import { readFileSync, writeFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import { first, second, setup } from './feedback-service.testutil'
import { issue, valueOf } from './feedback.testutil'

function backup(service: ReturnType<typeof setup>['service'], window = first) {
  const offer = valueOf(service.prepareRestart(window))
  if (offer.kind !== 'backup') throw new Error(offer.kind)
  return offer
}

function damaged(raw = '{') {
  const box = setup()
  writeFileSync(box.path, raw)
  return { ...box, raw }
}

it('verlangt eine Bestätigung im selben Fenster und vergisst sie beim Schließen und Neustart', () => {
  const { service, start, path, raw } = damaged()
  const { token } = backup(service)
  expect(service.restart(second, token)).toEqual({ reason: 'expired' })
  expect(start().restart(first, token)).toEqual({ reason: 'expired' })
  service.forget(first)
  expect(service.restart(first, token)).toEqual({ reason: 'expired' })
  expect(readFileSync(path, 'utf8')).toBe(raw)
  expect(service.drafts.list()).toEqual({ reason: 'feedback-corrupt' })
})

it('erkennt die neuere Fassung und bestätigt genau einmal, auch bei gleichzeitiger Rückfrage in zwei Fenstern', () => {
  const { service, start, path } = damaged('{"version":123,"entwuerfe":[]}')
  const a = backup(service)
  const b = backup(service, second)
  expect(a).toEqual({ kind: 'backup', path: b.path, source: path, reason: 'feedback-newer', token: expect.any(String) })
  expect(a.token).not.toBe(b.token)
  expect(service.restart(first, a.token)).toEqual({ value: true })
  expect(start().drafts.list()).toEqual({ value: [] })
  expect(service.restart(first, a.token)).toEqual({ reason: 'expired' })
  expect(service.restart(second, b.token)).toEqual({ reason: 'expired' })
  expect(service.prepareRestart(first)).toEqual({ reason: 'feedback-changed' })
})

it('ersetzt keine zwischenzeitlich geänderte Datei und erlaubt kein Wiederverwenden der Bestätigung', () => {
  const { service, path } = damaged()
  const firstOffer = backup(service)
  const next = backup(service)
  expect(service.restart(first, firstOffer.token)).toEqual({ reason: 'expired' })
  writeFileSync(path, 'anderer Inhalt')
  expect(service.restart(first, next.token)).toEqual({ reason: 'feedback-changed' })
  expect(service.restart(first, next.token)).toEqual({ reason: 'expired' })
  expect(readFileSync(path, 'utf8')).toBe('anderer Inhalt')
})

it('sperrt bei einer laufenden Anfrage und bei einem noch ungesicherten Link', async () => {
  const { service, consent, path, github } = setup()
  const waiting = deferred<{ value: typeof issue }>()
  github.create.mockReturnValueOnce(waiting.promise)
  const sent = service.publish(first, await consent())
  const original = readFileSync(path)
  writeFileSync(path, '')
  expect(service.prepareRestart(second)).toEqual({ reason: 'feedback-busy' })
  waiting.resolve({ value: issue })
  expect(valueOf(await sent).unsaved).toEqual({ issue })
  expect(service.prepareRestart(second)).toEqual({ reason: 'feedback-busy' })
  expect(readFileSync(path, 'utf8')).toBe('')
  writeFileSync(path, original)
  const row = valueOf(service.drafts.list())[0]!
  expect(valueOf(await service.reconcile(first, row)).draft.status.kind).toBe('published')
})

it('übernimmt aus einem fehlgeschlagenen Neustart keine Fehlertexte und verlangt eine neue Bestätigung', () => {
  const { service, store } = damaged()
  const fail = vi.fn(() => 'unavailable' as const)
  vi.spyOn(store, 'prepareRestart').mockReturnValueOnce({
    value: { kind: 'backup', path: 'privat', source: 'Original', reason: 'corrupt', restart: fail }
  })
  const { token } = backup(service)
  expect(service.restart(first, token)).toEqual({ reason: 'feedback-storage' })
  expect(service.restart(first, token)).toEqual({ reason: 'expired' })
  expect(fail).toHaveBeenCalledOnce()
})

it('kündigt dem Fenster genau das Ziel der späteren Sicherung an', () => {
  const { service, raw, path } = damaged()
  const offer = backup(service)
  expect(offer.source).toBe(path)
  expect(offer.path).not.toBe(path)
  expect(service.restart(first, offer.token)).toStrictEqual({ value: true })
  expect(readFileSync(offer.path, 'utf8')).toBe(raw)
})
