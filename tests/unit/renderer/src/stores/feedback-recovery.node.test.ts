/** Ein unlesbares Profil bleibt bis zur ausdrücklichen Bestätigung einer Sicherung geschützt (release/08). */
import { flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { expect, it } from 'vitest'
import { useFeedbackStore } from '@src/renderer/src/stores/feedback'
import { contract } from '@src/shared/contract'
import { deferred } from '@tests/support/deferred'
import { useFakeApi } from '@tests/unit/api-module'
import { createFakeApi } from '@tests/unit/fake-api'
import { draft, preview, withDeadline } from './feedback.testutil'

const reasons = ['feedback-corrupt', 'feedback-newer'] as const
const backup = {
  kind: 'backup',
  source: 'feedback.json',
  path: 'feedback.backup.json',
  token: preview.token,
  reason: reasons[0]
} as const
const healthy = { value: { registration: 2, version: '2', drafts: [] } }

function dialog() {
  const api = useFakeApi(createFakeApi())
  const store = useFeedbackStore(createPinia())
  api.answer(contract.feedback.close, () => true)
  return { api, store }
}

async function damaged(reason: (typeof reasons)[number] = reasons[0]) {
  const { api, store } = dialog()
  api.answer(contract.feedback.open, () => ({ reason, registration: 1 }))
  api.answer(contract.feedback.prepareRestart, () => ({ ok: true, value: { ...backup, reason } }))
  await store.open()
  return { api, store }
}

it.each(reasons)(
  'schützt bei %s die Anmeldung und beginnt erst nach einer bestätigten Sicherung neu',
  async (reason) => {
    const { api, store } = await damaged(reason)
    expect(store.registration).toBe(1)
    expect(store.recoveryReason).toBe(reason)
    expect(store.reason).toBe(reason)
    expect(store.blocked).toBe(true)
    store.update({ title: 'Eingabe' })
    await store.reload()
    expect(await store.select(draft.id)).toBe(false)
    expect(api.feedback.save).not.toHaveBeenCalled()
    expect(api.feedback.read).not.toHaveBeenCalled()
    expect(api.feedback.list).not.toHaveBeenCalled()
    expect(api.feedback.prepareRestart).not.toHaveBeenCalled()
    await store.restart(backup.token)
    await store.prepareRestart()
    expect(api.feedback.prepareRestart).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
    expect(store.recovery).toEqual({ ...backup, reason })
    await store.restart(draft.id)
    expect(api.feedback.restart).not.toHaveBeenCalled()
    api.answer(contract.feedback.restart, () => ({ ok: true, value: true }))
    api.answer(contract.feedback.open, () => healthy)
    const restarting = store.restart(backup.token)
    expect(store.recovery).toBeUndefined()
    await store.restart(backup.token)
    await restarting
    expect(api.feedback.restart).toHaveBeenCalledExactlyOnceWith({ registration: 1, token: backup.token })
    expect(api.feedback.close).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
    expect(store.registration).toBe(2)
    expect(store.version).toBe('2')
    expect(store.recoveryReason).toBeUndefined()
    expect(store.reason).toBeUndefined()
    expect(store.locked).toBe(false)
    await store.prepareRestart()
    expect(api.feedback.prepareRestart).toHaveBeenCalledOnce()
  }
)

it('bietet bei beschädigten Daten ohne Anmeldung und bei Schreibfehlern keine Sicherung an', async () => {
  const { api, store } = dialog()
  api.answer(contract.feedback.open, () => ({ reason: 'feedback-corrupt' }))
  await store.open()
  await store.prepareRestart()
  api.answer(contract.feedback.open, () => healthy)
  await store.open()
  api.answer(contract.feedback.save, () => ({ reason: 'feedback-newer' }))
  store.update({ title: 'Noch offen' })
  await flushPromises()
  expect(store.reason).toBe('feedback-newer')
  expect(store.recoveryReason).toBeUndefined()
  await store.prepareRestart()
  await store.open()
  expect(api.feedback.prepareRestart).not.toHaveBeenCalled()
  expect(store.fields.title).toBe('Noch offen')
  expect(await store.close()).toBe(false)
})

it('zeigt beim manuellen Verschieben nur den Pfad und lässt auch mit einem alten Token keine Sicherung zu', async () => {
  const { api, store } = await damaged()
  await store.prepareRestart()
  const manual = { kind: 'move', path: 'feedback.json' } as const
  api.answer(contract.feedback.prepareRestart, () => ({ ok: true, value: manual }))
  await store.prepareRestart()
  expect(store.recovery).toEqual(manual)
  await store.restart(backup.token)
  expect(api.feedback.restart).not.toHaveBeenCalled()
  api.answer(contract.feedback.open, () => healthy)
  await store.open()
  expect(store.registration).toBe(2)
  expect(store.recovery).toBeUndefined()
  expect(store.recoveryReason).toBeUndefined()
})

it('nennt nach einer gescheiterten Sicherung das Original zum Verschieben und verwirft die Zustimmung', async () => {
  const { api, store } = await damaged()
  await store.prepareRestart()
  api.answer(contract.feedback.restart, () => ({ reason: 'feedback-storage' }))
  await store.restart(backup.token)
  await store.restart(backup.token)
  expect(store.reason).toBe('feedback-storage')
  expect(store.recoveryReason).toBe(backup.reason)
  expect(store.recovery).toEqual({ kind: 'move', path: backup.source })
  expect(store.locked).toBe(true)
  expect(api.feedback.restart).toHaveBeenCalledOnce()
  expect(await store.close()).toBe(true)
  expect(api.feedback.close).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
  expect(store.recoveryReason).toBeUndefined()
  expect(store.recovery).toBeUndefined()
})

it.each(['expired', 'feedback-changed', 'feedback-busy'] as const)(
  'verbraucht die Freigabe auch bei %s',
  async (reason) => {
    const { api, store } = await damaged()
    await store.prepareRestart()
    api.answer(contract.feedback.restart, () => ({ reason }))
    await store.restart(backup.token)
    await store.restart(backup.token)
    expect(store.reason).toBe(reason)
    expect(store.recoveryReason).toBe(backup.reason)
    expect(store.recovery).toBeUndefined()
    expect(store.locked).toBe(true)
    expect(api.feedback.restart).toHaveBeenCalledOnce()
    expect(await store.close()).toBe(true)
    expect(api.feedback.close).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
    expect(store.recoveryReason).toBeUndefined()
  }
)

it('vergisst den Pfad und die Zustimmung nach Abbruch und Schließen', async () => {
  const { api, store } = await damaged()
  await store.prepareRestart()
  store.cancelRestart()
  await store.restart(backup.token)
  expect(store.recovery).toBeUndefined()
  await store.prepareRestart()
  await store.close()
  expect(store.recovery).toBeUndefined()
  expect(store.registration).toBeUndefined()
  api.answer(contract.feedback.open, () => ({ reason: 'feedback-corrupt', registration: 3 }))
  await store.open()
  await store.restart(backup.token)
  expect(api.feedback.restart).not.toHaveBeenCalled()
})

it('lässt eine abgebrochene Vorbereitung auch nach erneuter Auswahl nicht zurückkehren', async () => {
  const { api, store } = await damaged()
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.prepareRestart>>>()
  api.answer(contract.feedback.prepareRestart, () => pending.promise)
  const first = store.prepareRestart()
  store.cancelRestart()
  const next = { ...backup, token: draft.id }
  api.answer(contract.feedback.prepareRestart, () => ({ ok: true, value: next }))
  await store.prepareRestart()
  pending.resolve({ ok: true, value: backup })
  await first
  expect(store.recovery).toEqual(next)
  await store.restart(backup.token)
  expect(api.feedback.restart).not.toHaveBeenCalled()
})

it('liest nach unbeantworteter Sicherung frisch ein, ohne die Sicherung zu wiederholen', async () => {
  const { api, store } = await damaged()
  await store.prepareRestart()
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.restart>>>()
  api.answer(contract.feedback.restart, () => pending.promise)
  api.answer(contract.feedback.open, () => healthy)
  const { operation, deadline } = withDeadline(() => store.restart(backup.token))
  deadline.abort()
  await operation
  pending.resolve({ reason: 'feedback-storage' })
  await flushPromises()
  expect(store.registration).toBe(2)
  expect(store.locked).toBe(false)
  expect(store.reason).toBeUndefined()
  expect(api.feedback.restart).toHaveBeenCalledOnce()
})

it('öffnet bei verspäteter Sicherung keinen bereits geschlossenen Dialog', async () => {
  const { api, store } = await damaged()
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.restart>>>()
  api.answer(contract.feedback.restart, () => pending.promise)
  await store.prepareRestart()
  const restarting = store.restart(backup.token)
  await store.close()
  pending.resolve({ ok: true, value: true })
  await restarting
  expect(api.feedback.open).toHaveBeenCalledOnce()
  expect(store.registration).toBeUndefined()
  expect(store.recovery).toBeUndefined()
})

it.each(reasons)('meldet eine verspätete Registrierung mit %s nach Abbau, Schließen oder Frist ab', async (reason) => {
  for (const end of ['dispose', 'close', 'timeout'] as const) {
    const { api, store } = dialog()
    const pending = deferred<Awaited<ReturnType<typeof api.feedback.open>>>()
    api.answer(contract.feedback.open, () => pending.promise)
    const { operation, deadline } = withDeadline(() => store.open())
    if (end === 'timeout') {
      deadline.abort()
      await operation
    } else await store[end]()
    api.answer(contract.feedback.open, () => healthy)
    await store.open()
    pending.resolve({ reason, registration: 1 })
    await operation
    await flushPromises()
    expect(api.feedback.close).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
    expect(store.registration).toBe(2)
    expect(store.recoveryReason).toBeUndefined()
    expect(store.reason).toBeUndefined()
  }
})
