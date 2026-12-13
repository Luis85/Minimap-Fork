import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtemp, mkdir, realpath, rm } from 'node:fs/promises'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { managedInboxTools } from '@src/shared/agent-provider'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { issueManagedInboxIdentity } from '@src/main/adapters/app-data/inbox-identity'
import * as launch from '@src/main/adapters/inbox-stdio/launch'
import * as transport from '@src/main/adapters/inbox-stdio/transport'
import { runInboxStdio } from '@src/main/app/inbox-stdio'

let directory: string
let root: AbsolutePath
const file = (...names: string[]) => absolutePath(join(directory, 'Profil', ...names))
const request = () => ({ root, file, action: 'inbox' as const, client: undefined, turn: undefined })
const confirm = async () => {
  const bound = await inboxHost(file).bind(root, root, false, true)
  if ('reason' in bound) throw new Error(bound.reason)
  return bound.value
}

beforeEach(async () => {
  directory = await realpath(await mkdtemp(join(tmpdir(), 'inbox-einstieg-')))
  root = absolutePath(join(directory, 'Umgebung'))
  await mkdir(root)
})
afterEach(async () => {
  vi.restoreAllMocks()
  await rm(directory, { recursive: true, force: true })
})

it('verweigert ungültige Starts, unbekannte Stämme und mitgebrachte Identitäten bei der Einrichtung', async () => {
  const serve = vi.spyOn(transport, 'serveInbox').mockResolvedValue(undefined)
  const read = vi.spyOn(launch, 'readLaunch').mockResolvedValueOnce(undefined).mockResolvedValueOnce(request())
  expect(await runInboxStdio()).toBe(false)
  expect(await runInboxStdio()).toBe(false)
  await confirm()
  read.mockResolvedValueOnce({ ...request(), action: 'provision', client: 'fremd' })
  expect(await runInboxStdio()).toBe(false)
  read.mockResolvedValueOnce({ ...request(), action: 'provision', turn: 'fremd' })
  expect(await runInboxStdio()).toBe(false)
  expect(serve).not.toHaveBeenCalled()
}, 30000)

it('schließt den lokalen Kanal nach dem letzten Aufruf und begrenzt den einmaligen Turn auf seine Werkzeuge', async () => {
  const inboxId = await confirm()
  const read = vi.spyOn(launch, 'readLaunch').mockResolvedValue(request())
  const serve = vi.spyOn(transport, 'serveInbox').mockImplementation(async (connection) => {
    expect(await connection.request({ name: 'get_inbox_info', arguments: {} })).toHaveProperty('value')
  })
  expect(await runInboxStdio()).toBe(true)
  const [connection, tools] = serve.mock.calls[0]!
  expect(tools.some((t) => t.name === 'register_agent')).toBe(true)
  expect(await connection.request({})).toEqual({ reason: 'unavailable' })
  const slot = await issueManagedInboxIdentity(file, inboxId, Date.now() + 60000)
  if ('reason' in slot) throw new Error(slot.reason)
  read.mockResolvedValue({ ...request(), turn: slot.value.handle })
  serve.mockResolvedValue(undefined)
  expect(await runInboxStdio()).toBe(true)
  expect(serve.mock.calls[1]![1].map((t) => t.name).sort()).toEqual([...managedInboxTools].sort())
  expect(await runInboxStdio()).toBe(false)
  expect(serve).toHaveBeenCalledTimes(2)
}, 30000)
