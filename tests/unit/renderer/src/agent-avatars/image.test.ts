import { afterEach, expect, it, vi } from 'vitest'
import { is } from 'valibot'
import { makeAvatar, paintAvatar } from '@src/renderer/src/agent-avatars/image'
import { agentAvatarSchema } from '@src/shared/agent-profiles/avatar'
import { jpegAvatar, jpegTooTall, jpegTooWide } from '@tests/fakes/avatar'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('verwirft übergroße, fehlende und abgeschnittene JPEG-Köpfe vor dem Bilddecoder', async () => {
  const decode = vi.fn()
  vi.stubGlobal('createImageBitmap', decode)
  const canvas = document.createElement('canvas')
  expect(is(agentAvatarSchema, jpegAvatar)).toBe(true)
  for (const invalid of [jpegTooTall, jpegTooWide, 'data:image/jpeg;base64,/9j/2Q==', jpegAvatar.slice(0, 63)]) {
    expect(is(agentAvatarSchema, invalid)).toBe(false)
    expect(await paintAvatar(canvas, invalid)).toBe(false)
  }
  expect(decode).not.toHaveBeenCalled()
})

it('liefert nur Ausgaben des Canvas, die der Schreibvertrag annimmt', async () => {
  const bitmap = { width: 500, height: 300, close: vi.fn() }
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap))
  const context = { drawImage: vi.fn(), fillRect: vi.fn() }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D)
  const encode = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(jpegTooWide)
  const file = new File(['bild'], 'bild.png', { type: 'image/png' })
  expect(await makeAvatar(file)).toBeUndefined()
  encode.mockReturnValue(jpegAvatar)
  expect(await makeAvatar(file)).toBe(jpegAvatar)
})
