/** Der Speicher der Agenten-Turns (agent-inbox/61): räumt beim ersten Schreiben weg, was 30 Tage liegt. */
import { mkdtemp, readdir, rm, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { turnStore } from '@src/main/adapters/ollama/context-store'
import { sid } from '@tests/fakes/session-id'

it('löscht alte Verläufe und behält junge', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'minimap-turns-'))
  onTestFinished(() => rm(folder, { recursive: true, force: true }))
  const days = (count: number) => new Date(Date.now() - count * 24 * 60 * 60 * 1000)
  for (const [name, age] of [
    ['alt.json', 31],
    ['jung.json', 29]
  ] as const) {
    await writeFile(join(folder, name), '{}')
    await utimes(join(folder, name), days(age), days(age))
  }
  const id = sid('11111111-1111-4111-8111-111111111111')
  const store = turnStore(folder)
  expect(await store.write(id, { model: 'qwen3:1.7b', messages: [] })).toBe(true)
  const names = await readdir(folder)
  expect(names).toContain('jung.json')
  expect(names).not.toContain('alt.json')
  expect(await store.read(id)).toMatchObject({ value: { model: 'qwen3:1.7b' } })
})
