/** Ein Gespräch bleibt am Ende, solange man dort liest; happy-dom kennt keine Höhen. */
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue'
import { expect, it } from 'vitest'
import { useFollowEnd } from '@src/renderer/src/phone/composables/use-follow-end'
import { stubResize } from '../phone-page'

it('folgt neuen Nachrichten nur am Ende und hält das Rollen des Browsers beim Verkleinern nicht für Lesen', async () => {
  const { resize } = stubResize()
  const box = Object.assign(document.createElement('div'), { scrollTop: 0 })
  const size = { scrollHeight: 1_000, clientHeight: 400 }
  for (const name of ['scrollHeight', 'clientHeight'] as const)
    Object.defineProperty(box, name, { get: () => size[name] })
  const count = ref(0)
  let scrolled = (): void => {}
  const page = mount(
    defineComponent(() => {
      scrolled = useFollowEnd(shallowRef({ $el: box }), () => count.value)
      return () => h('div')
    })
  )
  const arrives = async () => {
    size.scrollHeight += 100
    count.value += 1
    await nextTick()
    await nextTick()
  }
  resize()
  expect(box.scrollTop).toBe(1_000)
  await arrives()
  expect(box.scrollTop).toBe(1_100)
  // Die Tastatur geht auf: Der Browser rollt, bevor die neue Höhe gemeldet ist.
  size.clientHeight = 200
  box.scrollTop = 300
  scrolled()
  resize()
  expect(box.scrollTop).toBe(1_100)
  box.scrollTop = 100
  scrolled()
  await arrives()
  expect(box.scrollTop).toBe(100)
  box.scrollTop = 1_000
  scrolled()
  await arrives()
  expect(box.scrollTop).toBe(1_300)
  page.unmount()
})
