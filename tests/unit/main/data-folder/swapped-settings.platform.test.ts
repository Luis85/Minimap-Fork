// Die Einstellungen im Projektordner für den Haupt-Teil einer Erweiterung (erweiterungen/52): Zwischen der Frage an die
// Regel des Datenordners und dem Zugriff wird `.minimap` gegen einen Verweis in den Datenordner getauscht (M2-68).
import { rename } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { viewOf } from '@src/main/data-folder/view'
import type { DataFolder } from '@src/main/ports/data-folder'
import { extensionApiOver } from '@tests/files/data-folder-operations'
import { contentsOf, dataFolderWorld, linkTo, SECRET_TEXT } from '@tests/files/data-folder-world'

const FILE = 'extension-settings/probe.json'

/** Ruft `method` als Haupt-Teil und tauscht nach der Antwort Nummer `turn` der Regel. */
async function swappedAt(turn: number, method: 'settings' | 'setSetting', input: object) {
  const world = await dataFolderWorld(
    'above',
    { [`ziel/${FILE}`]: JSON.stringify({ wert: SECRET_TEXT }) },
    { beside: { [`.minimap/${FILE}`]: '{"wert":"offen"}' } }
  )
  onTestFinished(() => world.dispose())
  const before = await contentsOf(world.data)
  const place = join(world.environment, '.minimap')
  let asked = 0
  const rule: DataFolder = {
    ...world.rule,
    async closed(...args) {
      const answer = await world.rule.closed(...args)
      if (++asked === turn) {
        await rename(place, join(world.environment, 'beiseite'))
        await linkTo(join(world.data, 'ziel'), place)
      }
      return answer
    },
    view: (files, caller) => viewOf(files, rule, caller)
  }
  const { environment } = world
  const api = extensionApiOver({ environment, files: { ...world.files, dataFolder: rule } })
  const answer = await api.call(method, { extension: 'probe', environment, ...input })
  return { answer, asked: asked >= turn, before, after: await contentsOf(world.data) }
}

it.each([
  ['settings', {}],
  ['setSetting', { scope: 'folder', key: 'wert', value: 'neu' }]
] as const)('%s: kein Wert aus dem Datenordner, keine Änderung darin', { timeout: 60_000 }, async (method, input) => {
  let turns = 0
  for (let turn = 1; ; turn++) {
    const { answer, asked, before, after } = await swappedAt(turn, method, input)
    expect(JSON.stringify(answer)).not.toContain(SECRET_TEXT)
    // Ohne `openat` lässt sich eine Änderung nicht verhindern, nur bemerken (siehe `door.ts`).
    if (process.platform === 'linux') expect(after).toEqual(before)
    else if ([...after].join() !== [...before].join()) expect(answer).toEqual({ reason: 'outside' })
    if (!asked) break
    turns++
  }
  expect(turns).toBeGreaterThan(0)
})
