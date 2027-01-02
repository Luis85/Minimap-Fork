/** Welche Anfrage dasteht und wann sie einen Tipper annimmt (remote-control/56, 367). */
import { effectScope, nextTick, shallowRef, computed } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteRequest, RemoteView } from '@src/shared/remote'
import { TOLD_MS, useAnswers } from '@src/renderer/src/phone/composables/use-answers'
import { SOON_MS, useAsked } from '@src/renderer/src/phone/composables/use-asked'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'

beforeEach(() => void vi.useFakeTimers())
let scope = effectScope()
afterEach(() => {
  scope.stop()
  scope = effectScope()
  vi.useRealTimers()
})
const ask = (requestId: string): RemoteRequest => ({
  requestId,
  actionId: 'a',
  runId: 'r',
  kind: 'command',
  subject: 'npm test',
  canApprove: true
})
const at = (status: RemoteView['status'], ...requests: RemoteRequest[]): RemoteView => ({
  sequence: 1,
  status,
  writable: false,
  control: true,
  requests
})
function asked(...first: RemoteRequest[]) {
  const read = shallowRef<RemoteView | undefined>(at('needs-you', ...first))
  return scope.run(() => {
    const answers = useAnswers()
    const view = computed(() => answers.without(read.value))
    const show = async (next: RemoteView, compare = answers.reading()) => {
      read.value = next
      compare(next)
      await nextTick()
    }
    /** Ein Tipp und die Zusage des Rechners nach `ms`. */
    const approve = async (request: RemoteRequest, ms = 0) => {
      document.dispatchEvent(new Event('pointerdown'))
      answers.underway.value = { request, decision: 'approve' }
      await vi.advanceTimersByTimeAsync(ms)
      answers.accept({ request, decision: 'approve' })
      answers.underway.value = undefined
      await nextTick()
    }
    return { ...answers, ...useAsked(view, answers), view, show, approve }
  })!
}

it('zeigt nach der Zusage gleich die nächste, und wie viele dahinter warten', async () => {
  const { request, more, approve } = asked(ask('1'), ask('2'), ask('3'))
  expect(more.value).toBe(2)
  await approve(ask('1'))
  expect(request.value?.requestId).toBe('2')
  expect(more.value).toBe(1)
})

it('nimmt die nächste sofort an, wenn der letzte Tipper lange her ist, sonst nach dem Rest der Zeit', async () => {
  const slow = asked(ask('1'), ask('2'))
  await slow.approve(ask('1'), GUARD_MS)
  expect(slow.guard()).toBeLessThanOrEqual(0)
  const fast = asked(ask('1'), ask('2'))
  await fast.approve(ask('1'), 100)
  expect(fast.guard()).toBe(GUARD_MS - 100)
})

it('wartet länger, wenn inzwischen das Eingabefeld dastand', async () => {
  const { approve, show, guard } = asked(ask('1'))
  await approve(ask('1'), GUARD_MS)
  await show(at('running'))
  await show(at('needs-you', ask('2')))
  expect(guard()).toBe(SOON_MS)
  await show(at('running'))
  await vi.advanceTimersByTimeAsync(TOLD_MS)
  await show(at('needs-you', ask('3')))
  expect(guard()).toBe(GUARD_MS)
})

it('lässt sich von einem Stand, der vor der Zusage gelesen wurde, nichts Beantwortetes zurückbringen', async () => {
  const { approve, show, reading, request, view } = asked(ask('1'))
  const early = reading()
  await approve(ask('1'))
  await show(at('needs-you', ask('1')), early)
  await vi.advanceTimersByTimeAsync(TOLD_MS * 2)
  expect(request.value).toBeUndefined()
  expect(view.value?.status).toBe('running')
})

it('zeigt sie wieder, wenn der Rechner sie danach noch lange als offen nennt', async () => {
  const { approve, show, request } = asked(ask('1'))
  await approve(ask('1'))
  await show(at('needs-you', ask('1')))
  expect(request.value).toBeUndefined()
  await vi.advanceTimersByTimeAsync(TOLD_MS)
  expect(request.value?.requestId).toBe('1')
})
