/** Die Dateien der Chats an echten Dateien (remote-control/375): große Texte im Hintergrund, Lesefehler, Aufräumen. */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { nodeChatFiles } from '@src/main/adapters/app-data/chat-files'

let root: string
beforeEach(() => (root = mkdtempSync(join(tmpdir(), 'chat-dateien-'))))
afterEach(() => rmSync(root, { recursive: true, force: true }))

const NAME = `${'a'.repeat(40)}.json`
const REFUSED = { reason: 'storage' }
function setup(whole = 'native-sessions.json') {
  const error = vi.fn()
  const old = { whole: join(root, whole), tail: join(root, 'tail.json') }
  const folder = join(root, 'native-chats')
  const files = nodeChatFiles({ folder, old }, process.platform === 'win32', async () => true, { error })
  return { files, error, folder, textOf: () => readFileSync(join(folder, NAME), 'utf8') }
}
async function* parts(...texts: string[]) {
  for (const text of texts) yield text
}

it('ersetzt die Datei im Hintergrund erst, wenn alle Teile dastehen, und lässt keinen Entwurf liegen', async () => {
  const { files, folder, textOf } = setup()
  expect(files.write(NAME, 'vorher')).toEqual({ value: true })
  const wanted = vi.fn(() => {
    expect(textOf()).toBe('vorher')
    return true
  })
  expect(await files.writeLater(NAME, parts('größe', 'r'), wanted)).toEqual({ value: true })
  expect(wanted).toHaveBeenCalledOnce()
  expect(textOf()).toBe('größer')
  expect(readdirSync(folder)).toEqual([NAME])
})

it('hebt eine beschädigte Datei Byte für Byte unter dem anderen Namen auf (remote-control/568)', () => {
  const { files, folder, error } = setup()
  files.write(NAME, '')
  const bytes = Buffer.from([0x7b, 0xff, 0xfe, 0x00])
  writeFileSync(join(folder, NAME), bytes)
  const aside = `${'a'.repeat(40)}.receipts.0123.defekt`
  expect(files.setAside(NAME, aside)).toEqual({ value: true })
  expect(readdirSync(folder)).toEqual([aside])
  expect(readFileSync(join(folder, aside))).toEqual(bytes)
  expect(files.setAside(NAME, aside)).toEqual(REFUSED)
  expect(error).toHaveBeenCalledWith('native-chats.set-aside', expect.any(Error))
  expect(readFileSync(join(folder, aside))).toEqual(bytes)
})

it('lässt alles, wie es ist, wenn den Text niemand mehr will', async () => {
  const { files, folder, textOf } = setup()
  files.write(NAME, 'vorher')
  expect(await files.writeLater(NAME, parts('nachher'), () => false)).toEqual({ value: false })
  expect(textOf()).toBe('vorher')
  expect(readdirSync(folder)).toEqual([NAME])
})

it('bricht ein Teil ab, bleibt die heile Datei, und der Grund steht im Protokoll', async () => {
  const { files, folder, error, textOf } = setup()
  files.write(NAME, 'vorher')
  async function* broken() {
    yield 'halb'
    throw Error('weg')
  }
  expect(await files.writeLater(NAME, broken(), () => true)).toEqual(REFUSED)
  expect(textOf()).toBe('vorher')
  expect(readdirSync(folder)).toEqual([NAME])
  expect(error).toHaveBeenCalledWith('native-chats.write-later', expect.any(Error))
})

it('scheitert das Öffnen, ist auch das eine Antwort', async () => {
  const { files, folder } = setup()
  expect(await files.writeLater(NAME, parts('neu'), () => true)).toEqual(REFUSED)
  expect(existsSync(folder)).toBe(false)
})

it('nennt einen Stempel, der sich nicht lesen lässt, statt zu werfen oder ihn für leer zu halten', () => {
  expect(setup().files.old.stamp()).toEqual({ value: '' })
  // An so einem Namen scheitert jedes System.
  const { files, error } = setup('nicht\0lesbar')
  expect(files.old.stamp()).toEqual(REFUSED)
  expect(error).toHaveBeenCalledWith('native-chats.stamp', expect.any(Error))
})
