/**
 * Mit eingeschalteten Interaktionen bleiben Studio und Inbox unberührt: Der Host
 * von `minimap-interactions` hat eigene Pipe und eigenen Ordner, und das
 * Aufräumen beim Start löscht nur seine eigenen Dateien, nie die Datei für
 * `--mcp-config` eines laufenden Studio-Zugs.
 */
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { interactionsToolHost } from '@src/main/adapters/interactions-mcp/host'
import { studioToolHost } from '@src/main/adapters/studio-tool/host'
import { absolutePath } from '@src/shared/brands'

vi.mock('@src/main/adapters/interactions-mcp/server?modulePath', () => ({ default: 'interactions.js' }))
vi.mock('@src/main/adapters/studio-tool/server?modulePath', () => ({ default: 'studio.js' }))

const folders: string[] = []
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
})

it('eigener Ordner und eigene Pipe; das Aufräumen lässt das Studio stehen', async () => {
  const base = mkdtempSync(join(tmpdir(), 'minimap-hosts-'))
  folders.push(base)
  const common = { packaged: false, system: process.platform, execPath: process.execPath }
  const studio = studioToolHost({ ...common, folder: absolutePath(join(base, 'studio-tool')) })
  const interactions = interactionsToolHost({ ...common, folder: absolutePath(join(base, 'interactions-tool')) })
  const studioConfig = await studio.writeConfig('studio-zug', '{"mcpServers":{}}')
  const interactionConfig = await interactions.writeConfig('lauf-1', '{"mcpServers":{}}')
  if (typeof studioConfig !== 'string' || typeof interactionConfig !== 'string') throw new Error('nicht geschrieben')
  writeFileSync(join(base, 'interactions-tool', 'notizen.txt'), 'fremd')

  await interactions.clearConfigs()

  expect(existsSync(studioConfig)).toBe(true)
  expect(existsSync(interactionConfig)).toBe(false)
  expect(readdirSync(join(base, 'interactions-tool'))).toEqual(['notizen.txt'])
  const studioPipe = await studio.listen(() => ({ receive: async () => ({}), closed: () => undefined }))
  const interactionPipe = await interactions.listen(() => ({ receive: async () => ({}), closed: () => undefined }))
  if ('reason' in studioPipe || 'reason' in interactionPipe) throw new Error('Pipe geht nicht auf')
  expect(interactionPipe.address).not.toBe(studioPipe.address)
  expect(studio.server?.args.join(' ')).toContain('studio.js')
  expect(interactions.server?.args.join(' ')).toContain('interactions.js')
  studioPipe.dispose()
  interactionPipe.dispose()
})
