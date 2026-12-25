/** Bilder vom Handy im Vertrag (remote-control/51): was der Rechner annimmt, und wie sie im Auftrag heißen. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { IMAGE_CHARS, imageAttachments, MAX_IMAGES, remoteImages } from '@src/shared/remote/images'

const png = 'data:image/png;base64,iVBORw0KGgo='

it.each([
  ['ein Bild', [png], true],
  ['so viele wie erlaubt', Array(MAX_IMAGES).fill(png), true],
  ['eines zu viel', Array(MAX_IMAGES + 1).fill(png), false],
  ['eine leere Liste', [], false],
  ['eine Adresse', ['https://example.org/a.png'], false],
  ['ein anderer Inhalt', ['data:image/svg+xml;base64,PHN2Zz4='], false],
  ['etwas hinter den Bilddaten', [png + '\n"onerror='], false],
  ['ein zu großes', ['data:image/png;base64,' + 'A'.repeat(IMAGE_CHARS)], false]
])('%s', (_name, images, valid) => expect(v.is(remoteImages, images)).toBe(valid))

it('hängt sie mit einem Namen je Stelle an', () => {
  const jpeg = 'data:image/jpeg;base64,/9j/'
  expect(imageAttachments([png, jpeg])).toEqual({
    attachments: [
      { name: 'bild-1.png', text: png },
      { name: 'bild-2.jpeg', text: jpeg }
    ],
    references: [
      { kind: 'attachment', name: 'bild-1.png' },
      { kind: 'attachment', name: 'bild-2.jpeg' }
    ]
  })
  expect(imageAttachments(undefined)).toEqual({ references: [] })
})
