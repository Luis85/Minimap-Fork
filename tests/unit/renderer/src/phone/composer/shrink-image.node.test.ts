import { afterEach, expect, it, vi } from 'vitest'
import { IMAGE_CHARS } from '@src/shared/remote/images'
import { fitted, shrinkImage } from '@src/renderer/src/phone/composer/shrink-image'

it.each([
  ['ein Foto im Querformat', { width: 4032, height: 3024 }, { width: 2000, height: 1500 }],
  ['ein hohes Bildschirmfoto', { width: 1206, height: 2622 }, { width: 920, height: 2000 }],
  ['ein kleines bleibt, wie es ist', { width: 300, height: 200 }, { width: 300, height: 200 }],
  ['ein Strich', { width: 9000, height: 1 }, { width: 2000, height: 1 }]
])('%s', (_name, size, result) => expect(fitted(size, 2000)).toEqual(result))

afterEach(() => vi.unstubAllGlobals())

/** Ein Browser, der ein Foto liest und je Versuch `urls` der Reihe nach zeichnet; ohne `context` zeichnet er nicht. */
function browser(urls: string[], context: object | null = { fillRect() {}, drawImage() {} }) {
  const bitmap = { width: 4000, height: 3000, close: vi.fn() }
  const drawn: number[] = []
  const canvas = {
    width: 0,
    getContext: () => context,
    toDataURL(this: { width: number }) {
      drawn.push(this.width)
      return urls.shift() ?? ''
    }
  }
  vi.stubGlobal('createImageBitmap', async () => bitmap)
  vi.stubGlobal('document', { createElement: () => ({ ...canvas }) })
  return { bitmap, drawn }
}
const JPEG = 'data:image/jpeg;base64,'

it('zeichnet kleiner, bis das Bild hineinpasst, und gibt das gelesene frei', async () => {
  const { bitmap, drawn } = browser([JPEG + 'a'.repeat(IMAGE_CHARS), JPEG + 'b'])
  expect(await shrinkImage(new Blob())).toBe(`${JPEG}b`)
  expect(drawn).toEqual([2000, 1600])
  expect(bitmap.close).toHaveBeenCalledOnce()
})

it('gibt nichts zurück, wenn es nie passt, der Browser kein JPEG kann, nicht zeichnet oder nicht liest', async () => {
  const { drawn } = browser(['data:image/png;base64,a', 'data:,', 'data:,'])
  expect(await shrinkImage(new Blob())).toBeUndefined()
  expect(drawn).toEqual([2000, 1600, 1100])
  const { bitmap } = browser([], null)
  expect(await shrinkImage(new Blob())).toBeUndefined()
  expect(bitmap.close).toHaveBeenCalledOnce()
  vi.stubGlobal('createImageBitmap', () => Promise.reject(new Error('unlesbar')))
  expect(await shrinkImage(new Blob())).toBeUndefined()
})
