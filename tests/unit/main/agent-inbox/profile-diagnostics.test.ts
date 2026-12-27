import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { ownsProfile, scanProfiles } from '@src/main/agent-inbox/scan'
import { readAgentProfile } from '@src/main/agent-profiles'
import { absolutePath } from '@src/shared/brands'

it.each([
  { path: 'assistant/profile.md', reason: 'outside', flat: false },
  { path: 'assistant/profile.md', reason: 'not-a-file', flat: false },
  { path: 'assistant.md', reason: 'outside', flat: false },
  { path: 'assistant.md', reason: 'not-a-file', flat: false },
  { path: 'assistant/profile.md', reason: 'outside', flat: true },
  { path: 'assistant/profile.md', reason: 'not-a-file', flat: true },
  { path: 'assistant', reason: 'outside', flat: false },
  { path: 'assistant', reason: 'outside', flat: true }
])('meldet den abgelehnten Pfad $path bei $reason (intakte Einzeldatei: $flat)', async ({ path, reason, flat }) => {
  const temp = await realpath(await mkdtemp(join(tmpdir(), 'inbox-profil-')))
  onTestFinished(() => rm(temp, { recursive: true, force: true }))
  const root = absolutePath(join(temp, 'projekt'))
  const entry = '.minimap/agents/' + path
  const destination = join(root, entry)
  const agents = join(root, '.minimap', 'agents')
  await mkdir(agents, { recursive: true })
  if (path !== 'assistant') await mkdir(join(agents, 'assistant'))
  if (flat) {
    await writeFile(join(agents, 'assistant.md'), '---\nschema_version: 1\nid: assistant\nname: Hilfe\n---\n')
    expect(await readAgentProfile(environmentFiles, root, 'assistant')).toMatchObject({
      ok: true,
      profile: { id: 'assistant' }
    })
  }
  if (reason === 'outside') {
    const outside = join(temp, 'extern')
    await mkdir(outside)
    await symlink(outside, destination, 'junction')
  } else await mkdir(destination)
  expect(await readAgentProfile(environmentFiles, root, 'assistant')).toEqual({ reason })
  const { scan } = await scanProfiles(environmentFiles, root, ['agent:assistant'])
  expect(scan.result.profiles).toEqual([])
  expect(scan.result.diagnostics).toEqual([{ kind: 'profile', entry, reason }])
  expect(ownsProfile(scan.result, 'assistant')).toBe(true)
})
