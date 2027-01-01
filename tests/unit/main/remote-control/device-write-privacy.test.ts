/** Eine einmal geprüfte Gerätekennung genügt nicht zum Schreiben in einen umgelenkten Ordner. */
import { noCredentials } from '@tests/fakes/no-credentials'
import { expect, it, vi } from 'vitest'
import type { RemoteStart } from '@src/shared/remote'
import { absolutePath } from '@src/shared/brands'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { root, shared, startable } from './computer'

async function setup(tree = root) {
  const provider = fakeNativeProvider('complete')
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  const folders = fakeNativeFolders()
  let blocked = false
  let redirect = false
  folders.list = async () => ({ value: [{ path: tree, key: 'root', busy: false }] })
  const claim = folders.claim.bind(folders)
  folders.claim = async (...args) => {
    if (args[2] && redirect) blocked = true
    return claim(tree, args[1], args[2], args[3])
  }
  const sources = { dataFolder: { ...noCredentials, closed: async (path: string) => blocked && path === tree } }
  const { chat, sessions, sources: local } = await shared({ folders, provider, sources })
  local.start.worktrees.create = async () => ({ path: tree, branch: 'test' })
  const [first, second] = await chat.starts.projects()
  const order: RemoteStart = {
    project: first!.id,
    request: crypto.randomUUID(),
    provider: 'fake',
    model: 'm',
    profile: 'ask-first',
    prompt: 'Test',
    effort: null,
    folder: tree === root ? 'main' : 'worktree'
  }
  const begin = () => chat.starts.start(order, () => true)
  return {
    chat,
    sessions,
    start,
    order,
    begin,
    other: second!.id,
    close: () => {
      blocked = true
    },
    redirect: () => {
      redirect = true
    }
  }
}

it('prüft beim Start nach der Ordnerbelegung erneut und entfernt den leeren Chat', async () => {
  const { begin, redirect, start, sessions } = await setup(absolutePath('/worktree'))
  redirect()
  expect(await begin()).toHaveProperty('reason')
  expect(start).not.toHaveBeenCalled()
  expect(sessions.overview.list(root).sessions).toHaveLength(0)
})

it('prüft bei einem Folgeauftrag nach der Ordnerbelegung erneut', async () => {
  const { chat, begin, start, redirect } = await setup()
  const reply = await begin()
  if ('reason' in reply) throw Error(reply.reason)
  const { id } = reply.row
  const view = await chat.read(id)
  redirect()
  expect(await chat.send(id, 'Weiter', view!.sequence)).toHaveProperty('reason')
  expect(start).toHaveBeenCalledOnce()
})

it('gibt eine Startkennung nur im ursprünglichen Projekt erneut aus', async () => {
  const { chat, begin, order, other, start } = await setup()
  const original = await begin()
  expect(original).toHaveProperty('row')
  expect(await chat.starts.start({ ...order, project: other }, () => true)).toEqual({ reason: 'changed' })
  expect(await begin()).toEqual(original)
  expect(start).toHaveBeenCalledOnce()
})

it('liefert nach einer Sperre des Worktrees keine Zeile aus einem früheren Start zurück', async () => {
  const { begin, close, start } = await setup(absolutePath('/worktree'))
  expect(await begin()).toHaveProperty('row')
  close()
  expect(await begin()).toHaveProperty('reason')
  expect(start).toHaveBeenCalledOnce()
})
