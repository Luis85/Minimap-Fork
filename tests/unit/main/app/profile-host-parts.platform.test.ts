/** Das Profil auf der Platte, wie die App es zusammenbaut: Was an den Chats auffiel, steht an einer Stelle. */
import { readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { profileOn } from '@src/main/app/profile-host-parts'
import { APP_FILES } from '@src/main/ports/app-data'
import type { PlatformId } from '@src/main/ports/host-platform'
import type { AbsolutePath } from '@src/shared/brands'
import { run, useComposeFolder } from './compose-fakes'
import { paths } from './profile-migration.testutil'

useComposeFolder()
const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
const file = (...parts: string[]) => join(run.folder, ...parts) as AbsolutePath
const opened = () => {
  const profile = profileOn(process.platform as PlatformId)(file, log, paths)
  profile.history.load()
  return profile
}

it('nennt eine beschädigte Liste neben den Hinweisen der Chats, bis sie wieder heil ist', () => {
  writeFileSync(file(APP_FILES.sessionFavorites), JSON.stringify({ version: 1, 'terminal-1': true }))
  writeFileSync(file(APP_FILES.chatList), '{"sessions":')
  const profile = opened()
  expect(profile.history.notices()).toEqual([{ reason: 'list-broken' }])
  expect(profile.sessionFavorites.has('terminal-1')).toBe(true)
  // Die beschädigte liegt beiseite.
  expect(readdirSync(run.folder).some((name) => name.startsWith(`${APP_FILES.chatList}.corrupt-`))).toBe(true)
  expect(opened().history.notices()).toEqual([])
})
