import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { is } from 'valibot'
import AgentAvatarPicker from '@src/renderer/src/agent-avatars/AgentAvatarPicker.vue'
import AvatarImage from '@src/renderer/src/agent-avatars/AvatarImage.vue'
import { makeAvatar, maxBytes } from '@src/renderer/src/agent-avatars/image'
import { agentAvatarSchema, avatarLimit } from '@src/shared/agent-profiles/avatar'
import { deferred } from '@tests/support/deferred'
import { jpegAvatar as jpeg } from '@tests/fakes/avatar'

const props = { language: 'de', name: 'Ada Lovelace' } as const
const file = new File(['bild'], 'picture.png', { type: 'image/png' })
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('zeigt anfangs Initialen und neun verschiedene Ausschnitte, wählt und setzt zurück', async () => {
  const view = mount(AgentAvatarPicker, { props })
  expect(view.get('.avatar-preview').text()).toBe('AL')
  const positions = view.findAll('.preset').map((item) => item.attributes('style'))
  expect(new Set(positions).size).toBe(9)
  await view.get('button[aria-label="Echo"]').trigger('click')
  await view.setProps({ avatar: 'echo' })
  expect(view.get('button[aria-label="Echo"]').attributes('aria-pressed')).toBe('true')
  await view.get('button[aria-label="Initialen"]').trigger('click')
  expect(view.emitted('change')).toEqual([['echo'], [undefined]])
  view.unmount()
})

it('nimmt nur Vorlagen oder kompakte eingebettete JPEG-Bilder an', () => {
  for (const invalid of [
    'https://example.org/a.jpg',
    'file:///a.jpg',
    'data:image/svg+xml;base64,AAAA',
    'unknown',
    jpeg + 'A'.repeat(avatarLimit)
  ]) {
    expect(is(agentAvatarSchema, invalid)).toBe(false)
  }
  expect(is(agentAvatarSchema, jpeg)).toBe(true)
  expect(is(agentAvatarSchema, 'nova')).toBe(true)
})

it('zeigt bei defekten Bildern wieder die Initialen', async () => {
  vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error()))
  const view = mount(AvatarImage, { props: { avatar: jpeg }, slots: { default: 'AL' } })
  await flushPromises()
  expect(view.text()).toBe('AL')
  view.unmount()
})

function mockCanvas() {
  const drawImage = vi.fn()
  const context = { drawImage, fillRect: vi.fn() }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(jpeg)
  const bitmap = { width: 500, height: 300, close: vi.fn() }
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap))
  return { bitmap, drawImage }
}

it('schneidet die Mitte aus und gibt nur das neu gezeichnete Bild weiter', async () => {
  const { bitmap, drawImage } = mockCanvas()
  const view = mount(AgentAvatarPicker, { props })
  const input = view.get('input')
  Object.defineProperty(input.element, 'files', { value: [file] })
  await input.trigger('change')
  await flushPromises()
  expect(drawImage).toHaveBeenCalledWith(bitmap, 100, 0, 300, 300, 0, 0, 160, 160)
  expect(bitmap.close).toHaveBeenCalledOnce()
  expect(view.emitted('change')).toEqual([[jpeg]])
  expect(view.emitted('busy')).toEqual([[true], [false]])
  await view.setProps({ avatar: jpeg })
  await flushPromises()
  expect(drawImage).toHaveBeenCalledTimes(2)
  view.unmount()
})

it('behält bei ungeeigneten Dateien die bisherige Auswahl', async () => {
  const view = mount(AgentAvatarPicker, { props: { ...props, avatar: 'nova' } })
  const input = view.get('input')
  Object.defineProperty(input.element, 'files', { value: [new File(['x'], 'a.svg', { type: 'image/svg+xml' })] })
  await input.trigger('change')
  await flushPromises()
  expect(view.get('[role="alert"]').text()).toContain('Dateityp')
  expect(view.emitted('change')).toBeUndefined()
  const large = new File(['x'], 'large.jpg', { type: 'image/jpeg' })
  Object.defineProperty(large, 'size', { value: maxBytes + 1 })
  expect(await makeAvatar(large)).toBeUndefined()
  view.unmount()
})

it('überschreibt eine spätere Auswahl nicht mit einem noch ladenden Bild', async () => {
  const { bitmap } = mockCanvas()
  const pending = deferred<typeof bitmap>()
  vi.stubGlobal('createImageBitmap', vi.fn().mockReturnValue(pending.promise))
  const view = mount(AgentAvatarPicker, { props })
  const input = view.get('input')
  Object.defineProperty(input.element, 'files', { value: [file] })
  await input.trigger('change')
  await view.get('button[aria-label="Wave"]').trigger('click')
  pending.resolve(bitmap)
  await flushPromises()
  expect(view.emitted('change')).toEqual([['wave']])
  view.unmount()
})

it('wechselt die Beschriftung der Bildwahl mit der Sprache', async () => {
  const view = mount(AgentAvatarPicker, { props })
  expect(view.get('legend').text()).toBe('Profilbild')
  await view.setProps({ language: 'en' })
  expect(view.get('legend').text()).toBe('Profile picture')
  expect(view.get('.upload').text()).toBe('Choose image')
  expect(view.get('[aria-label="Initials"]').attributes('aria-pressed')).toBe('true')
  view.unmount()
})
