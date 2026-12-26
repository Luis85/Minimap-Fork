/**
 * `project-kit.*` gegen den Kern ohne Fenster, gefragt mit der CLI über die Tür (geteilte-domaene/11): Der Zustand kommt
 * auch dort; schreiben und entfernen kann ihn mit keiner Stufe jemand anders als der Mensch am Fenster.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { sampleKit } from '@tests/fakes/project-kit'
import { run, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

it('nennt den Zustand der Datei und lässt sie mit „Steuern“ unverändert', async () => {
  const template = join(run.folder, 'packages', 'project-kit')
  mkdirSync(template, { recursive: true })
  writeFileSync(join(template, 'kit.mjs.txt'), sampleKit(2))
  const folder = project()
  const { ask } = await serveFolders([folder])
  expect(await ask(folder, ['project-kit', 'status'])).toMatchObject({ ok: true, result: { state: 'missing' } })
  mkdirSync(join(folder, '.minimap'))
  const kit = join(folder, '.minimap', 'kit.mjs')
  writeFileSync(kit, sampleKit(1))
  expect(await ask(folder, ['project-kit', 'status'])).toMatchObject({
    result: { state: 'outdated', installed: 1, offered: 2 }
  })
  const input = JSON.stringify({ token: 'a'.repeat(64), replace: true })
  for (const verb of ['write', 'remove'])
    expect(await ask(folder, ['project-kit', verb, input])).toMatchObject({ ok: false, reason: 'human-only' })
  expect(readFileSync(kit, 'utf8')).toBe(sampleKit(1))
})
