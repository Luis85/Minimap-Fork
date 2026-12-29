/** Bedienung der bewussten Sicherung und des Neubeginns im Feedbackdialog (release/08). */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import FeedbackDialog from '@src/renderer/src/components/dialogs/FeedbackDialog.vue'
import { contract } from '@src/shared/contract'
import type { OutputOf } from '@src/shared/contract/define'
import { feedback as de } from '@src/shared/i18n/de/feedback'
import { deferred } from '@tests/support/deferred'
import { fakeApi, type FakeApi } from '@tests/unit/api-module'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'

afterEach(unmountLeftovers)

const prepareLabel = 'Sicherung vorbereiten'
const restartLabel = 'Sichern und neu beginnen'
const reasonCases = ['feedback-corrupt', 'feedback-newer'] as const
const registration = 7
const backup = {
  kind: 'backup',
  source: '/profil/feedback.json',
  path: '/profil/feedback-2026-12-29.backup.json',
  token: '309dc88a-9514-476b-b1ad-39a700b921ac',
  reason: 'feedback-corrupt'
} as const
const healthy = { value: { registration: 8, version: '1.2.3', drafts: [] } }
const editor = 'textarea[required]'

async function openRecovery(
  opening: OutputOf<typeof contract.feedback.open> = { reason: backup.reason, registration }
) {
  const api = fakeApi()
  api.answer(contract.feedback.open, () => opening)
  api.answer(contract.feedback.close, () => true)
  api.answer(contract.feedback.prepareRestart, () => ({ ok: true, value: backup }))
  const { wrapper } = mountWithApp(FeedbackDialog, { api, attach: true })
  await flushPromises()

  const button = (label: string) => wrapper.findAll('button').find((item) => item.text() === label && item.isVisible())

  function action(label: string) {
    const found = button(label)
    expect(found, label).toBeDefined()
    expect(found!.element.disabled, label).toBe(false)
    return found!.element
  }

  async function click(label: string) {
    const target = action(label)
    target.focus()
    target.click()
    await flushPromises()
  }

  return { api, wrapper, button, action, click }
}

function expectNoDraftChangesOrAccountCalls(api: FakeApi) {
  const calls = {
    accountList: api.accounts.list,
    accountCheck: api.accounts.check,
    accountLogin: api.accounts.login,
    preview: api.feedback.preview,
    reconcile: api.feedback.reconcile,
    publish: api.feedback.publish,
    save: api.feedback.save,
    remove: api.feedback.remove,
    changed: api.feedback.changed
  }
  for (const [label, call] of Object.entries(calls)) {
    expect(call, label).not.toHaveBeenCalled()
  }
}

it.each(reasonCases)('zeigt bei %s die Pfade und Folgen erst nach der Vorbereitung', async (reason) => {
  const { api, wrapper, button, action, click } = await openRecovery({ reason, registration })
  const offer = deferred<OutputOf<typeof contract.feedback.prepareRestart>>()
  api.answer(contract.feedback.prepareRestart, () => offer.promise)

  expect(wrapper.text()).toContain(de.errors[reason])
  expect(wrapper.find(editor).exists()).toBe(false)
  expect(button(restartLabel)).toBeUndefined()
  expect(api.feedback.prepareRestart).not.toHaveBeenCalled()
  expect(wrapper.text()).not.toContain(backup.source)
  expect(wrapper.text()).not.toContain(backup.path)
  await click(prepareLabel)

  expect(api.feedback.prepareRestart).toHaveBeenCalledExactlyOnceWith({ registration })
  expect(wrapper.text()).not.toContain(backup.source)
  expect(wrapper.text()).not.toContain(backup.path)
  expect(button(restartLabel)).toBeUndefined()

  offer.resolve({ ok: true, value: { ...backup, reason } })
  await flushPromises()

  expect(wrapper.text()).toContain(backup.source)
  expect(wrapper.text()).toContain(backup.path)
  expect(wrapper.text()).toMatch(/offen\w* (?:versand)?versuche/i)
  expect(wrapper.text()).toMatch(/belege/i)
  expect(wrapper.text()).toMatch(/liste/i)
  expect(wrapper.text()).toMatch(/verschwind|entfern|nicht mehr|verloren|fehl/i)
  expect(wrapper.find(editor).exists()).toBe(false)
  expect(document.activeElement).toBe(action(de.cancel))
  expect(api.feedback.restart).not.toHaveBeenCalled()
  expectNoDraftChangesOrAccountCalls(api)
})

it.each(['feedback-changed', 'feedback-busy'] as const)(
  'bietet bei %s eine hier mögliche Abhilfe an',
  async (reason) => {
    const { api, wrapper, click, action } = await openRecovery()
    api.answer(contract.feedback.prepareRestart, () => ({ reason }))
    await click(prepareLabel)
    expect(wrapper.get('[role="alert"]').text()).toContain(de.retryOpen)
    expect(wrapper.text()).not.toContain(de.saveAsNew)
    api.answer(contract.feedback.open, () => healthy)
    const retry = action(de.retryOpen)
    retry.click()
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('input[type="text"]').element)
    expectNoDraftChangesOrAccountCalls(api)
  }
)

it('meldet den Fortschritt schon während der Vorbereitung', async () => {
  const { api, wrapper, click } = await openRecovery()
  const offer = deferred<OutputOf<typeof contract.feedback.prepareRestart>>()
  api.answer(contract.feedback.prepareRestart, () => offer.promise)
  await click(prepareLabel)
  expect(wrapper.findAll('[role="status"]').map((item) => item.text())).toContain('Bereitet die Sicherung vor …')
  offer.resolve({ ok: true, value: backup })
  await flushPromises()
  expect(wrapper.text()).not.toContain('Bereitet die Sicherung vor …')
})

it('verwirft Mehrfachklicks zur Bestätigung und liest nach einem erfolgreichen Neubeginn erneut', async () => {
  const { api, wrapper, action, click } = await openRecovery()
  const restarted = deferred<OutputOf<typeof contract.feedback.restart>>()
  const reread = deferred<OutputOf<typeof contract.feedback.open>>()
  api.answer(contract.feedback.restart, () => restarted.promise)
  api.answer(contract.feedback.open, () => reread.promise)
  await click(prepareLabel)
  const confirm = action(restartLabel)

  confirm.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }))
  await flushPromises()
  expect(api.feedback.restart).not.toHaveBeenCalled()

  confirm.click()
  confirm.click()
  await flushPromises()
  expect(api.feedback.restart).toHaveBeenCalledExactlyOnceWith({ registration, token: backup.token })
  expect(wrapper.findAll('[role="status"]').map((item) => item.text())).toContain('Sichert die Rückmeldungen …')
  expect(api.feedback.open).toHaveBeenCalledTimes(1)
  expect(wrapper.find(editor).exists()).toBe(false)

  restarted.resolve({ ok: true, value: true })
  await flushPromises()
  expect(api.feedback.open).toHaveBeenCalledTimes(2)
  expect(wrapper.find(editor).exists()).toBe(false)

  reread.resolve(healthy)
  await flushPromises()
  const description = wrapper.get<HTMLTextAreaElement>(editor)
  expect(description.isVisible()).toBe(true)
  expect(description.element.disabled).toBe(false)
  expect(description.element.value).toBe('')
  expect(document.activeElement).toBe(wrapper.get('input[type="text"]').element)
  expect(wrapper.text()).not.toContain(backup.path)
  expectNoDraftChangesOrAccountCalls(api)
})

it('verwirft beim Abbrechen das Angebot und wartet auf eine neue Vorbereitung', async () => {
  const { api, wrapper, button, click } = await openRecovery()
  await click(prepareLabel)
  await click(de.cancel)

  expect(button(restartLabel)).toBeUndefined()
  expect(wrapper.text()).not.toContain(backup.source)
  expect(wrapper.text()).not.toContain(backup.path)
  expect(wrapper.find(editor).exists()).toBe(false)
  expect(api.feedback.restart).not.toHaveBeenCalled()
  expect(api.feedback.open).toHaveBeenCalledTimes(1)

  const token = '25d2ba0e-69b9-495e-95ab-c4001ae0c7ca'
  api.answer(contract.feedback.prepareRestart, () => ({ ok: true, value: { ...backup, token } }))
  api.answer(contract.feedback.restart, () => ({ ok: true, value: true }))
  api.answer(contract.feedback.open, () => healthy)
  await click(prepareLabel)
  await click(restartLabel)

  expect(api.feedback.prepareRestart).toHaveBeenCalledTimes(2)
  expect(api.feedback.restart).toHaveBeenCalledExactlyOnceWith({ registration, token })
  expectNoDraftChangesOrAccountCalls(api)
})

function expectManualMove({ wrapper, button }: Awaited<ReturnType<typeof openRecovery>>) {
  expect(wrapper.text()).toMatch(/verschieb/i)
  expect(wrapper.text()).toContain(backup.source)
  expect(wrapper.text()).not.toContain(backup.path)
  expect(button(prepareLabel)).toBeUndefined()
  expect(button(restartLabel)).toBeUndefined()
  expect(wrapper.find(editor).exists()).toBe(false)
}

it('nennt beim manuellen Verschieben den Originalpfad und wartet auf erneutes Laden', async () => {
  const dialog = await openRecovery()
  const { api, wrapper, click } = dialog
  api.answer(contract.feedback.prepareRestart, () => ({ ok: true, value: { kind: 'move', path: backup.source } }))
  await click(prepareLabel)

  expectManualMove(dialog)
  expect(api.feedback.restart).not.toHaveBeenCalled()
  expect(api.feedback.open).toHaveBeenCalledTimes(1)

  api.answer(contract.feedback.open, () => healthy)
  await click(de.retryOpen)

  expect(api.feedback.open).toHaveBeenCalledTimes(2)
  expect(wrapper.get(editor).isVisible()).toBe(true)
  expect(document.activeElement).toBe(wrapper.get('input[type="text"]').element)
  expect(wrapper.text()).not.toContain(backup.source)
  expectNoDraftChangesOrAccountCalls(api)
})

it('zeigt bei einem Speicherfehler nach der Bestätigung nur das Original zum Verschieben', async () => {
  const dialog = await openRecovery()
  const { api, click } = dialog
  api.answer(contract.feedback.restart, () => ({ reason: 'feedback-storage' }))
  await click(prepareLabel)
  await click(restartLabel)

  expectManualMove(dialog)
  expect(api.feedback.restart).toHaveBeenCalledExactlyOnceWith({ registration, token: backup.token })
  expect(api.feedback.open).toHaveBeenCalledTimes(1)

  api.answer(contract.feedback.open, () => healthy)
  await click(de.retryOpen)
  expect(api.feedback.open).toHaveBeenCalledTimes(2)
  expectNoDraftChangesOrAccountCalls(api)
})

it('bietet ohne Registrierung nur erneutes Laden an', async () => {
  const { api, wrapper, button, click } = await openRecovery({ reason: 'feedback-corrupt' })
  expect(button(prepareLabel)).toBeUndefined()
  expect(button(restartLabel)).toBeUndefined()
  expect(wrapper.find(editor).exists()).toBe(false)

  api.answer(contract.feedback.open, () => healthy)
  await click(de.retryOpen)

  expect(api.feedback.open).toHaveBeenCalledTimes(2)
  expect(wrapper.get(editor).isVisible()).toBe(true)
  expect(api.feedback.prepareRestart).not.toHaveBeenCalled()
  expect(api.feedback.restart).not.toHaveBeenCalled()
  expectNoDraftChangesOrAccountCalls(api)
})

it('behält beim Durchlaufen der Antworten den Fokus in der Rückfrage zur Sicherung', async () => {
  const { action, click, api } = await openRecovery()
  await click(prepareLabel)
  const back = action(de.cancel)
  const start = action(restartLabel)
  expect(document.activeElement).toBe(back)
  back.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }))
  expect(document.activeElement).toBe(start)
  start.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
  expect(document.activeElement).toBe(back)
  expect(api.feedback.restart).not.toHaveBeenCalled()
})
