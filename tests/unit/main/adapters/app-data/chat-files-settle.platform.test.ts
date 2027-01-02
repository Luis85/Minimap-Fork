/** Scheitert nach dem Umbenennen nur noch die Bestätigung des Ordners, liegt die Datei trotzdem beiseite (remote-control/568). */
import { fsyncSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { nodeChatFiles } from '@src/main/adapters/app-data/chat-files'
import { profileFolder } from '@tests/support/profile-folder'

vi.mock('node:fs', async (original) => {
  const fs = await original<typeof import('node:fs')>()
  return { ...fs, fsyncSync: vi.fn(fs.fsyncSync) }
})

it('gilt als beiseitegelegt, und der Fehler steht im Protokoll', () => {
  const { file } = profileFolder()
  const folder = file('native-chats')
  const error = vi.fn()
  const old = { whole: file('alt.json'), tail: file('ende.json') }
  const files = nodeChatFiles({ folder, old }, process.platform === 'win32', async () => true, { error })
  const [name, aside] = ['a.receipts.json', 'a.receipts.0123.defekt']
  expect(files.write(name, '{')).toEqual({ value: true })
  vi.mocked(fsyncSync).mockImplementation(() => {
    throw Error('EIO')
  })
  expect(files.setAside(name, aside)).toEqual({ value: true })
  expect(readdirSync(folder)).toEqual([aside])
  expect(readFileSync(join(folder, aside), 'utf8')).toBe('{')
  // Unter Windows bestätigt Minimap den Ordner nicht.
  if (process.platform !== 'win32') expect(error).toHaveBeenCalledWith('native-chats.settle', expect.any(Error))
})
