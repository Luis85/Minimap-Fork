/** Wo die Agenten-API auf dem echten System speichert (agenten-zugriff/45): Dateinamen, die `docs/breaking-changes.md` zusagt. */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import type { AppFiles } from '@src/main/host'
import { agentApiHostParts } from '@src/main/app/agent-api-host-parts'

const home = vi.hoisted(() => ({ folder: '' }))
vi.mock('node:os', async (original) => {
  const real = await original<typeof import('node:os')>()
  return { ...real, homedir: () => home.folder || real.homedir() }
})

it('das Journal der Erteilungen liegt in den Nutzerdaten unter agent-api/', () => {
  const userData = mkdtempSync(join(tmpdir(), 'minimap-nutzerdaten-'))
  onTestFinished(() => rmSync(userData, { recursive: true, force: true }))
  const appFiles = { file: (...path: string[]) => join(userData, ...path) } as unknown as AppFiles
  const journal = agentApiHostParts('linux', '/app/out/main/index.js').grantJournalFile(appFiles)
  expect(journal.append([{ kind: 'began', at: 1 }])).toEqual({ ok: true })
  expect(readdirSync(join(userData, 'agent-api'))).toEqual(['grants-0001.jsonl'])
})

it('der Gerätebestand liegt daneben, und der alte kommt aus ~/.minimap-remote (agenten-zugriff/59)', async () => {
  const root = mkdtempSync(join(tmpdir(), 'minimap-nutzerdaten-'))
  onTestFinished(() => {
    home.folder = ''
    rmSync(root, { recursive: true, force: true })
  })
  home.folder = join(root, 'konto')
  const appFiles = { file: (...path: string[]) => join(root, 'daten', ...path) } as unknown as AppFiles
  const profile = 'minimap-app:' + join(root, 'daten', 'remote-control')
  const old = join(home.folder, '.minimap-remote', createHash('sha256').update(profile).digest('hex') + '.json')
  mkdirSync(join(home.folder, '.minimap-remote'), { recursive: true })
  writeFileSync(old, '[]')
  const devices = agentApiHostParts('linux', '/app/out/main/index.js').deviceFile(appFiles)
  expect(await devices.moveOld()).toBe('now')
  expect(existsSync(old)).toBe(false)
  expect(await devices.write([])).toEqual({ ok: true })
  expect(readdirSync(join(root, 'daten', 'agent-api')).toSorted()).toEqual([
    expect.stringMatching(/^devices-before-profile-[0-9a-f]{12}\.json$/),
    'devices.json'
  ])
  // Der Fingerabdruck des Zertifikats liegt beim Bestand der Geräte (agenten-zugriff/63).
  const known = agentApiHostParts('linux', '/app/out/main/index.js').certificateFile(appFiles)
  expect(await known.write('AB' + ':AB'.repeat(31))).toEqual({ ok: true })
  expect(readdirSync(join(root, 'daten', 'agent-api'))).toContain('remote-certificate.json')
})
