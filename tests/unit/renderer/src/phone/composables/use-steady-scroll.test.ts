// Die Leseposition bleibt, wenn über dem Gelesenen etwas dazukommt (remote-control/214).
import { afterEach, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { useSteadyScroll } from '@src/renderer/src/phone/composables/use-steady-scroll'

afterEach(() => vi.restoreAllMocks())

/** Zwei Abschnitte, 100 hoch; der erste ist weggerollt. Vor sie kommt ein dritter. */
async function insertAbove(scrollTop: number) {
  const box = document.createElement('div')
  box.append(document.createElement('section'), document.createElement('section'))
  document.body.append(box)
  box.scrollTop = scrollTop
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const at = this === box ? 0 : [...box.children].indexOf(this) * 100 - box.scrollTop
    return new DOMRect(0, at, 100, 100)
  })
  const answer = ref(0)
  const scope = effectScope()
  scope.run(() => useSteadyScroll(() => box, answer))
  answer.value++
  // Vue ruft Beobachter vor dem Zeichnen; das Zeichnen selbst ist hier nachgestellt.
  void Promise.resolve().then(() => box.prepend(document.createElement('section')))
  await nextTick()
  await nextTick()
  scope.stop()
  box.remove()
  return box.scrollTop
}

it('rückt um die Höhe dessen nach, was darüber dazukam', async () => {
  expect(await insertAbove(130)).toBe(230)
})

it('bleibt am Anfang, wenn dort jemand steht', async () => {
  expect(await insertAbove(0)).toBe(0)
})

it('folgt den Zeilen, die stehen bleiben, nicht der einen, die wandert', async () => {
  const box = document.createElement('div')
  const rows = Array.from({ length: 6 }, () => document.createElement('li'))
  box.append(...rows)
  document.body.append(box)
  box.scrollTop = 150
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const at = this === box ? 0 : [...box.children].indexOf(this) * 100 - box.scrollTop
    return new DOMRect(0, at, 100, this === box ? 400 : 100)
  })
  const answer = ref(0)
  const scope = effectScope()
  scope.run(() => useSteadyScroll(() => box, answer))
  answer.value++
  void Promise.resolve().then(() => box.append(rows[1]!))
  await nextTick()
  await nextTick()
  scope.stop()
  box.remove()
  expect(box.scrollTop).toBe(50)
})
