import { mkdir, mkdtemp, realpath, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { ownsProfile, scanProfiles } from '@src/main/agent-inbox/scan'
import { absolutePath } from '@src/shared/brands'

it.each([
  ['assistant/profile.md', 'outside'],
  ['assistant/profile.md', 'not-a-file'],
  ['assistant.md', 'outside'],
  ['assistant.md', 'not-a-file']
])('meldet den vorhandenen Profilpfad %s bei %s', async (path, reason) => {
  const temp = await realpath(await mkdtemp(join(tmpdir(), 'inbox-profil-')))
  onTestFinished(() => rm(temp, { recursive: true, force: true }))
  const root = absolutePath(join(temp, 'projekt'))
  const entry = '.minimap/agents/' + path
  const destination = join(root, entry)
  await mkdir(join(root, '.minimap', 'agents', 'assistant'), { recursive: true })
  if (reason === 'outside') {
    const outside = join(temp, 'extern')
    await mkdir(outside)
    await symlink(outside, destination, 'junction')
  } else await mkdir(destination)
  const { scan } = await scanProfiles(environmentFiles, root, ['agent:assistant'])
  expect(scan.result.profiles).toEqual([])
  expect(scan.result.diagnostics).toEqual([{ kind: 'profile', entry, reason }])
  expect(ownsProfile(scan.result, 'assistant')).toBe(true)
})
