/** Alte Dialoge können beim Abbau noch schließen oder bis zum nächsten Rendern einen Klick empfangen. */
import { expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { mountWithApp } from '@tests/unit/mount'
import EnvironmentQuestions from '@src/renderer/src/components/dialogs/EnvironmentQuestions.vue'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'

function askTwice() {
  const { wrapper } = mountWithApp(EnvironmentQuestions, { attach: true })
  const dialogs = useDialogsStore()
  const controller = new AbortController()
  const choose = vi.fn()
  const first = dialogs.confirm(
    { title: 'Entwurf sichern?', action: 'Sichern', alternative: { label: 'Verwerfen', choose } },
    controller.signal
  )
  const second = dialogs.confirm({ title: 'Weiterarbeiten?', action: 'Weiter' })
  return { wrapper, controller, choose, first, second }
}

it('das Nein beim Abbau nach Abbruch gilt nur der ersten Rückfrage', async () => {
  const { wrapper, controller, choose, first, second } = askTwice()
  await nextTick()
  expect(wrapper.get('#confirm-title').text()).toBe('Entwurf sichern?')
  controller.abort()
  expect(await first).toBe(false)
  await nextTick()
  expect(choose).not.toHaveBeenCalled()
  expect(wrapper.get('#confirm-title').text()).toBe('Weiterarbeiten?')
  await wrapper.get('button.confirm').trigger('click')
  expect(await second).toBe(true)
  expect(wrapper.find('.confirm-dialog').exists()).toBe(false)
  wrapper.unmount()
})

it('ein Klick auf den alten Knopf nach dem Abbruch verwirft nichts und beantwortet die Folgefrage nicht', async () => {
  const { wrapper, controller, choose, first, second } = askTwice()
  await nextTick()
  const old = wrapper.get('button.alternative').element
  controller.abort()
  old.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  expect(choose).not.toHaveBeenCalled()
  expect(await first).toBe(false)
  await nextTick()
  await wrapper.get('button.confirm').trigger('click')
  expect(await second).toBe(true)
  wrapper.unmount()
})

it('ein rechtzeitiger Klick wählt Verwerfen genau einmal und die nächste Frage bleibt bedienbar', async () => {
  const { wrapper, controller, choose, first, second } = askTwice()
  await nextTick()
  await wrapper.get('button.alternative').trigger('click')
  controller.abort()
  expect(await first).toBe(false)
  expect(choose).toHaveBeenCalledOnce()
  await wrapper.get('button.cancel').trigger('click')
  expect(await second).toBe(false)
  wrapper.unmount()
})
