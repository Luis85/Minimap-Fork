/** Gesendete Bilder aus dem Protokoll der CLI (remote-control/227), gegen das, was `claudeMessage` wirklich schickt. */
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as v from 'valibot'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { sentImage } from '@src/main/adapters/claude-native/sent-images'
import { sessionIdSchema } from '@src/shared/brands'
import { claudeMessage } from '@src/shared/prompts/encode/claude'

const session = v.parse(sessionIdSchema, '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11')
let claude: string
beforeEach(async () => {
  claude = await mkdtemp(join(tmpdir(), 'minimap-bilder-'))
})
afterEach(() => rm(claude, { recursive: true, force: true }))

/** Die Zeile, wie die CLI sie ablegt: die geschickte Nachricht mit eigenen Feldern daneben. */
function sent(text: string, ...pictures: number[]): string {
  const references = pictures.map((_picture, at) => ({ kind: 'attachment' as const, name: `bild-${at + 1}.png` }))
  const images = pictures.map((byte) => ({ kind: 'png' as const, bytes: Uint8Array.of(137, 80, 78, 71, byte) }))
  const made = claudeMessage(session, { text, references: [], images, skills: [] }, references)
  if ('reason' in made) throw Error(made.reason)
  return JSON.stringify({ ...JSON.parse(made.value), uuid: crypto.randomUUID(), sessionId: session })
}
const base64 = (byte: number) => Buffer.of(137, 80, 78, 71, byte).toString('base64')
async function transcript(lines: string[], folder = 'projekt') {
  await mkdir(join(claude, 'projects', folder), { recursive: true })
  await writeFile(join(claude, 'projects', folder, `${session}.jsonl`), lines.join('\n') + '\n')
}
const query = { sessionId: session, prompt: 'Was ist das?', names: ['bild-1.png'], nth: 0, same: 1, index: 0 }

it('findet das Bild an seiner Nachricht, auch das zweite', async () => {
  await transcript(['kaputt "image"', sent('Etwas anderes', 1), sent('Was ist das?', 2, 3), sent('Was ist das?')])
  const names = ['bild-1.png', 'bild-2.png']
  expect(await sentImage(claude, { ...query, names, index: 1 })).toEqual({ type: 'image/png', data: base64(3) })
  expect(await sentImage(claude, { ...query, names, index: 2 })).toBeUndefined()
  expect(await sentImage(claude, query)).toBeUndefined()
})

it('unterscheidet gleiche Nachrichten und zählt vom Ende, wenn der Verlauf die ältesten nicht mehr hat', async () => {
  await transcript([1, 2, 3].map((byte) => sent('Was ist das?', byte)))
  const second = { ...query, nth: 1, same: 3 }
  expect((await sentImage(claude, second))?.data).toBe(base64(2))
  expect((await sentImage(claude, { ...query, nth: 1, same: 2 }))?.data).toBe(base64(3))
  // Eine fehlt im Protokoll: Welche, ist nicht zu sagen.
  expect(await sentImage(claude, { ...query, nth: 1, same: 4 })).toBeUndefined()
})

it('liest nichts ohne Protokoll, bei zweien und über einen Verweis', async () => {
  expect(await sentImage(claude, query)).toBeUndefined()
  await transcript([sent('Was ist das?', 1)])
  await transcript([sent('Was ist das?', 1)], 'zweiter')
  expect(await sentImage(claude, query)).toBeUndefined()
  await rm(join(claude, 'projects', 'zweiter'), { recursive: true })
  expect(await sentImage(claude, query)).toBeDefined()
  const file = join(claude, 'projects', 'projekt', `${session}.jsonl`)
  await writeFile(join(claude, 'fremd'), sent('Was ist das?', 1))
  await rm(file)
  await symlink(join(claude, 'fremd'), file).catch(() => undefined)
  expect(await sentImage(claude, query)).toBeUndefined()
})
