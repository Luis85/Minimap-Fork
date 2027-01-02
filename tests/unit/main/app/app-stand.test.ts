/** `app.updated` beim Start mit einem anderen Stand (remote-control/142). */
import { expect, it } from 'vitest'
import { jsonLastStand } from '@src/main/adapters/app-data/last-stand'
import { reportUpdate } from '@src/main/app/app-stand'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import { memoryAppData } from '@tests/fakes/app-data'
import { recordingEvents } from '@tests/fakes/event-sink'

const one = 'a'.repeat(40)
const two = 'b'.repeat(40)

function app(data: Pick<AppData, 'read' | 'setKey'> = memoryAppData().appData) {
  /** Ein Start; `head` ohne Wert: Git antwortet nicht. */
  return async (version: string, head?: string, packaged = false) => {
    const events = recordingEvents()
    await reportUpdate({
      info: { version, packaged, appPath: '/app' },
      git: { head: async () => (head ? { value: head + '\n' } : { reason: 'exit' }) },
      last: jsonLastStand(data),
      events
    })
    return events.events.map(({ name, payload }) => [name, payload])
  }
}

it('meldet einen neuen Commit einmal, beim ersten Start und beim gewöhnlichen Neustart nichts', async () => {
  const start = app()
  expect(await start('1.4.0', one)).toEqual([])
  expect(await start('1.4.0', one)).toEqual([])
  expect(await start('1.4.0', two)).toEqual([['app.updated', { from: `1.4.0+${one}`, to: `1.4.0+${two}` }]])
  expect(await start('1.4.0', two)).toEqual([])
})

it('vergleicht ein Paket nur nach der Version', async () => {
  const start = app()
  await start('1.4.0', one, true)
  expect(await start('1.4.0', two, true)).toEqual([])
  expect(await start('1.5.0', two, true)).toEqual([['app.updated', { from: '1.4.0', to: '1.5.0' }]])
})

it('hält einen unlesbaren Commit nicht für ein Update', async () => {
  const start = app()
  await start('1.4.0', one)
  expect(await start('1.4.0')).toEqual([])
  expect(await start('1.4.0', one)).toEqual([])
  expect(await start('1.4.0', two)).toHaveLength(1)
})

it('meldet nichts, was es sich nicht merken kann, und liest über einen kaputten Stand hinweg', async () => {
  const broken = memoryAppData({ [APP_FILES.lastStand]: { stand: 3 } }).appData
  const start = app(broken)
  expect(await start('1.4.0', one)).toEqual([])
  const full = app({ read: (file) => broken.read(file), setKey: () => ({ ok: false, reason: 'unavailable' }) as never })
  expect(await full('1.4.0', two)).toEqual([])
})
