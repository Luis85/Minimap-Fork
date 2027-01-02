/** Prüft die Kombination aus eingebauter Kennung und Feed ohne Netzwerk oder vollständiges Paket. */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { updateFeedProblems } from '../../../scripts/lib/check-update-feed.mjs'
import { asarHeader } from './asar-header.testutil'

const github = 'provider: github\nowner: MichaelKayos\nrepo: Minimap\nupdaterCacheDirName: minimap-updater\n'
const release = { minimapRelease: 'github' }

describe('Update-Feed im gebauten Paket', () => {
  let resources: string
  beforeEach(() => {
    resources = mkdtempSync(join(tmpdir(), 'minimap-feed-'))
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    rmSync(resources, { recursive: true, force: true })
  })

  function pack(metadata: object, feed?: string) {
    const data = Buffer.from(JSON.stringify(metadata))
    const header = asarHeader({ 'package.json': { offset: '0', size: data.length } })
    writeFileSync(join(resources, 'app.asar'), Buffer.concat([header, data]))
    if (feed !== undefined) writeFileSync(join(resources, 'app-update.yml'), feed)
  }

  it('akzeptiert ein Release nur mit Kennung im Archiv und dem vorgesehenen GitHub-Feed', () => {
    pack(release, github)
    vi.stubEnv('MINIMAP_RELEASE_BUILD', 'github')
    expect(updateFeedProblems(resources)).toEqual([])
    vi.stubEnv('MINIMAP_RELEASE_BUILD', undefined)
    expect(updateFeedProblems(resources)).toHaveLength(2)
  })

  it('lässt auch in der CI lokale Pakete und Test-Builds ohne Kennung und Feed', () => {
    vi.stubEnv('GITHUB_ACTIONS', 'true')
    vi.stubEnv('MINIMAP_RELEASE_BUILD', undefined)
    pack({ version: '0.1.0-ci.1' })
    expect(updateFeedProblems(resources)).toEqual([])
    expect(updateFeedProblems(resources, true)).toHaveLength(2)
  })

  it('prüft Kennung und Feed unabhängig voneinander', () => {
    pack({ minimapRelease: true }, github)
    expect(updateFeedProblems(resources, true)).toEqual([expect.stringContaining('minimapRelease')])
    pack({}, github)
    expect(updateFeedProblems(resources, false)).toEqual([expect.stringContaining('app-update.yml')])
  })

  it.each([
    github.replace('github', 'generic'),
    github.replace('MichaelKayos', 'Fork'),
    github.replace('Minimap', 'Anderes'),
    github + 'host: example.org',
    github + 'protocol: http',
    github + 'repo: Minimap',
    'provider: ['
  ])('weist einen falschen oder nicht lesbaren Feed zurück (%#)', (feed) => {
    pack(release, feed)
    expect(updateFeedProblems(resources, true)).toEqual([expect.stringContaining('app-update.yml')])
  })

  it('meldet ein defektes Archiv auch bei lokalem Bau', () => {
    writeFileSync(join(resources, 'app.asar'), 'defekt')
    expect(updateFeedProblems(resources, false)).toEqual([expect.stringContaining('app.asar/package.json')])
  })
})
