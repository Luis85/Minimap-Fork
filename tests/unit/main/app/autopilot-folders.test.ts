import { it, expect, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { reserveAutomaticFolder } from '@src/main/app/autopilot-parts'
import { createNativeFolders } from '@src/main/git'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
const root = absolutePath('C:/repo')
const cwd = absolutePath('C:/ticket')
it('schließt native Schreiber und Autopilot in derselben Arbeitskopie gegenseitig aus', async () => {
  const folders = createNativeFolders({
    platform: 'win32',
    linked: async () => [cwd],
    realPath: async (path) => path,
    directoryId: async (path) => path,
    reserve: () => ({ dispose: vi.fn() }),
    occupied: async () => () => false
  })
  const listing = await folders.list(root)
  if ('reason' in listing) throw Error(listing.reason)
  const key = listing.value[1]!.key
  const chat = await folders.claim(root, key, true)
  if ('reason' in chat) throw Error(chat.reason)
  expect(await reserveAutomaticFolder(folders, root, cwd)).toBeUndefined()
  chat.value.dispose()
  const automatic = await reserveAutomaticFolder(folders, root, cwd)
  expect(automatic).toBeDefined()
  expect(await folders.claim(root, key, true)).toEqual({ reason: 'busy' })
  automatic?.dispose()
  expect(await folders.claim(root, key, true)).toHaveProperty('value')
})
it('verwirft fehlende, belegte und inzwischen verschobene Arbeitskopien', async () => {
  const folders = fakeNativeFolders()
  expect(await reserveAutomaticFolder(folders, root, cwd)).toBeUndefined()
  const dispose = vi.fn()
  vi.spyOn(folders, 'claim')
    .mockResolvedValueOnce({ reason: 'busy' })
    .mockResolvedValueOnce({ value: { path: cwd, key: 'root', dispose } })
  expect(await reserveAutomaticFolder(folders, root, root)).toBeUndefined()
  expect(await reserveAutomaticFolder(folders, root, root)).toBeUndefined()
  expect(dispose).toHaveBeenCalledOnce()
  vi.spyOn(folders, 'list').mockResolvedValue({ reason: 'missing-folder' })
  expect(await reserveAutomaticFolder(folders, root, root)).toBeUndefined()
})
