/**
 * Wie der Start des Kerns `spawn` ruft (agenten-zugriff/32), für jedes System auf jedem. Den echten Kindprozess prüft
 * core-launcher.platform.test.ts, sein Überleben ohne CLI tests/e2e/eigenschaften/kern-ohne-fenster.e2e.mjs.
 */
import { PassThrough } from 'node:stream'
import { EventEmitter } from 'node:events'
import { expect, it, vi } from 'vitest'
import { coreLauncher } from '@src/main/adapters/core-launcher'
import type { PlatformId } from '@src/main/ports/host-platform'

const spawn = vi.hoisted(() => vi.fn())
vi.mock('node:child_process', () => ({ spawn }))

const launch = (system: PlatformId) =>
  coreLauncher({ system, env: { DISPLAY: ':0' }, program: async () => ({ file: 'app' }) }).launch(() => {})

it.each<PlatformId>(['win32', 'darwin', 'linux'])(
  'löst den Kern unter %s von der CLI: Sonst endete er mit ihr, und mit ihm laufende Arbeit',
  async (system) => {
    const streams = { stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough() }
    spawn.mockReturnValue(Object.assign(new EventEmitter(), streams))
    await launch(system)
    const options = spawn.mock.lastCall?.[2]
    expect(options).toMatchObject({ detached: true, stdio: ['pipe', 'pipe', 'pipe'] })
    // Verbärge unter Windows das erste Fenster des Kerns.
    expect(options).not.toHaveProperty('windowsHide')
  }
)

it('stellt `serve` vor alles, was der Aufruf anhängt: Nur als erstes Argument startet der Kern ohne Fenster', async () => {
  const streams = { stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough() }
  spawn.mockReturnValue(Object.assign(new EventEmitter(), streams))
  const program = async () => ({ file: 'app', args: ['.'], last: ['--user-data-dir=/p'] })
  await coreLauncher({ system: 'linux', env: {}, program }).launch(() => {}, ['--remote'])
  const args = ['.', 'serve', '--remote', '--ozone-platform=headless', '--user-data-dir=/p']
  expect(spawn.mock.lastCall?.slice(0, 2)).toEqual(['app', args])
})

it('wirft `spawn` sofort, etwa während eines Updates, ist das ein Kern, der ohne „bereit“ mit dem Fehlertext endet', async () => {
  spawn.mockImplementation(() => {
    throw new Error('spawn ETXTBSY')
  })
  const core = await launch('linux')
  if ('reason' in core) throw new Error(core.reason)
  core.send('stop')
  core.kill()
  expect(await core.ended).toEqual({ code: null, errors: 'spawn ETXTBSY' })
})
