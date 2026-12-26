/**
 * Die Rechte der Workflows gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/89): Die CLI erreicht keine der
 * Operationen, auch nicht mit „Steuern“, und im Profil ändert sich nichts.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { run, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

it('jeder Ordner bekommt human-only, und das Register der Freigaben entsteht gar nicht erst', async () => {
  const folders = [project(), project()]
  const { ask } = await serveFolders(folders, { level: 'control' })
  const version = { id: 'bauen', version: 'v1', file: 'Bauen.bpmn' }
  const calls: [string, object][] = [
    ['grant', { right: { kind: 'version', ...version, keys: ['alles'] } }],
    ['revoke', { file: version.file }],
    ['save-secret', { name: 'registry', value: 'sehr-geheim' }],
    ['activate', { plan: { ...version, permissions: [] }, values: {} }]
  ]
  for (const folder of folders)
    for (const [verb, input] of calls)
      expect(await ask(folder, ['workflows', verb, JSON.stringify(input)]), verb).toMatchObject({
        ...{ ok: false, reason: 'human-only' }
      })
  const stored = ['workflow-policy.json', 'workflow-triggers.json'].map((name) => join(run.folder, name))
  for (const file of stored) if (existsSync(file)) expect(readFileSync(file, 'utf8')).not.toContain('sehr-geheim')
  expect(started.order).not.toContain('fenster.start')
}, 20_000)
