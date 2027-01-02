/** Der nachgeladene Feedback-Dialog schützt seinen Entwurf auch auf der Startseite (release/08). */
import { flushPromises } from '@vue/test-utils'
import { defineAsyncComponent, defineComponent, h, reactive } from 'vue'
import { expect, it, vi } from 'vitest'
import { useFollowers } from '@src/renderer/src/composables/use-followers'
import { useEditingStore, type LeaveCheck } from '@src/renderer/src/stores/editing'
import { useWindowLeave } from '@src/renderer/src/stores/leave-guards'
import { deferred } from '@tests/support/deferred'
import { mountWithApp } from '@tests/unit/mount'

function openWindow() {
  const check = vi.fn<LeaveCheck>(async () => false)
  const unsaved = vi.fn(() => true)
  const visible = reactive({ dialog: false, environment: false })
  const Dialog = defineAsyncComponent(async () =>
    defineComponent({
      setup() {
        useWindowLeave(check, unsaved)
        return () => null
      }
    })
  )
  const Environment = defineComponent({
    setup() {
      useFollowers([useEditingStore()])
      return () => null
    }
  })
  const { wrapper, api } = mountWithApp({
    render: () => [visible.dialog && h(Dialog), visible.environment && h(Environment)]
  })

  function listeners(count: number) {
    expect(api.listeners('app.unsavedQuestion')).toBe(count)
    expect(api.listeners('app.leaveForReload')).toBe(count)
    expect(api.listeners('app.leaveRequested')).toBe(count)
  }
  return { wrapper, api, visible, listeners, check, unsaved }
}

it.each([
  ['dialog', 'dialog'],
  ['dialog', 'environment'],
  ['environment', 'dialog'],
  ['environment', 'environment']
] as const)('zuerst %s eingehängt, zuerst %s abgebaut', async (first, removed) => {
  const { visible, listeners, api, wrapper, check, unsaved } = openWindow()
  listeners(0)
  visible[first] = true
  await flushPromises()
  listeners(1)
  visible.dialog = true
  visible.environment = true
  await flushPromises()
  listeners(1)
  visible[removed] = false
  await flushPromises()
  listeners(1)

  api.emit('app.unsavedQuestion', 1)
  api.emit('app.leaveRequested', 2)
  await flushPromises()
  expect(api.app.answerUnsaved).toHaveBeenCalledExactlyOnceWith({ requestId: 1, unsaved: visible.dialog })
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 2, allowed: !visible.dialog })

  wrapper.unmount()
  listeners(0)
  api.emit('app.unsavedQuestion', 3)
  api.emit('app.leaveRequested', 4)
  await flushPromises()
  expect(check).toHaveBeenCalledTimes(Number(visible.dialog))
  expect(unsaved).toHaveBeenCalledTimes(Number(visible.dialog))
  expect(api.app.answerUnsaved).toHaveBeenCalledOnce()
  expect(api.app.answerLeave).toHaveBeenCalledOnce()
})

it('meldet beim Neuladen ohne Ordner auch während der Rückfrage Ungesichertes und lässt Zustimmung widerrufen', async () => {
  const { visible, check, api, wrapper } = openWindow()
  const pending = deferred<boolean>()
  check.mockImplementation((_revoke, acknowledge) => {
    acknowledge()
    return pending.promise
  })
  visible.dialog = true
  await flushPromises()
  api.emit('app.leaveForReload', 1)
  api.emit('app.leaveRequested', 1)
  expect(api.app.checkingLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 1 })
  const [revoke, , reloads] = check.mock.calls[0]!
  expect(reloads).toBe(true)
  api.emit('app.unsavedQuestion', 2)
  expect(api.app.answerUnsaved).toHaveBeenCalledExactlyOnceWith({ requestId: 2, unsaved: true })
  expect(api.app.answerLeave).not.toHaveBeenCalled()

  pending.resolve(true)
  await flushPromises()
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 1, allowed: true })
  revoke()
  expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 1, allowed: false })
  wrapper.unmount()
})

it('zählt Besitzer je Fenster, auch wenn ein zweiter Dialog in einem anderen Fenster folgt', async () => {
  const first = openWindow()
  first.visible.dialog = true
  await flushPromises()
  const second = openWindow()
  second.visible.dialog = true
  await flushPromises()
  first.listeners(1)
  second.listeners(1)
  first.wrapper.unmount()
  first.listeners(0)
  second.listeners(1)
  second.wrapper.unmount()
  second.listeners(0)
})
