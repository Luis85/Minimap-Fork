// Das Testprofil nach einem gescheiterten Fall (testarchitektur/96): wieder wie angelegt, ohne Reste.
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { keepSeededProfile, restoreSeededProfile } from '../../../scripts/lib/e2e-profile.mjs'

let root: string
let profile: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'minimap-e2e-profile-'))
  profile = join(root, 'profile')
  await mkdir(profile)
  await writeFile(join(profile, 'environments.json'), 'Vorlage')
})
afterEach(() => rm(root, { recursive: true, force: true }))

it('entfernt, was ein Fall liegen ließ, und stellt Geändertes her', async () => {
  await keepSeededProfile(root)
  await mkdir(join(profile, 'Sandboxes', 'rest'), { recursive: true })
  await writeFile(join(profile, 'environments.json'), 'geändert')

  await restoreSeededProfile(root)

  expect(await readdir(profile)).toEqual(['environments.json'])
  expect(await readFile(join(profile, 'environments.json'), 'utf8')).toBe('Vorlage')
})

it('lässt das Profil ohne Vorlage, wie es ist', async () => {
  await restoreSeededProfile(root)
  expect(await readdir(profile)).toEqual(['environments.json'])
})
