import { tmpdir } from 'node:os'
import { realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { readLaunch } from '@src/main/adapters/inbox-stdio/launch'

afterEach(() => vi.unstubAllGlobals())
const base = tmpdir()
function launch(args: string[], env: Record<string, string>) {
  vi.stubGlobal('process', { ...process, argv: ['node', 'programm', ...args], env })
  return readLaunch('win32')
}
it('bindet die Umgebung an den echten Pfad und entfernt Identitätsmerkmale vor dem Start', async () => {
  const env = { APPDATA: base, MINIMAP_INBOX_CLIENT: 'Kanal', MINIMAP_INBOX_TURN: 'Turn' }
  const scope = await launch(['inbox', '--environment', base], env)
  expect(scope).toMatchObject({ action: 'inbox', root: await realpath(base), client: 'Kanal', turn: 'Turn' })
  expect(scope?.file('daten')).toBe(join(base, 'Minimap', 'daten'))
  expect(env).toEqual({ APPDATA: base })
})
it('weist Mehrdeutigkeit, relative Pfade, fehlende Profile und unbekannte Umgebungen ab', async () => {
  const args = ['provision', '--environment', base]
  const env = { APPDATA: base }
  expect(await launch([...args, 'Zusatz'], env)).toBeUndefined()
  expect(await launch(['inbox', '--environment', '.'], env)).toBeUndefined()
  expect(await launch(args, {})).toBeUndefined()
  expect(await launch(args, { APPDATA: 'relativ' })).toBeUndefined()
  expect(await launch(['inbox', '--environment', join(base, randomUUID())], env)).toBeUndefined()
  expect((await launch(args, env))?.action).toBe('provision')
})
