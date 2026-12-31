/** Vollständiger Entwurf ohne GitHub, Tags oder einen Paketbau (release-workflow/04). */
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'
import { prepareRelease, validateRelease } from '../../../scripts/lib/release-candidate.mjs'

const commit = 'abcdef0123456789abcdef0123456789abcdef01'
const sha = commit.slice(0, 7)
const repo = 'example/Minimap'
const version = '1.0.0-beta.2'

function checkout({
  head = commit,
  base = commit,
  manifest = version,
  lock = { version: manifest, packages: { '': { version: manifest } } },
  tag = ''
}: { head?: string; base?: string; manifest?: string; lock?: unknown; tag?: string } = {}) {
  const commands = new Map([
    ['rev-parse --verify HEAD', head],
    [`merge-base ${commit} refs/remotes/origin/main`, base],
    [`show ${commit}:package.json`, JSON.stringify({ version: manifest })],
    [`show ${commit}:package-lock.json`, JSON.stringify(lock)],
    [`tag --list v${manifest}`, tag]
  ])
  return (...args: string[]) => {
    const command = args.join(' ')
    const result = commands.get(command)
    if (result === undefined) throw new Error(`Unerwarteter Git-Aufruf: ${command}`)
    return result
  }
}

describe('Eingaben für einen Release-Entwurf', () => {
  it('übergibt nur geprüfte Werte und markiert Vorabversionen', () => {
    expect(validateRelease(commit.toUpperCase(), version, checkout())).toBe(
      `kind=release\nversion=${version}\nsha=${sha}\ntitle=Minimap ${version} (${sha})\nprerelease=true\n`
    )
    expect(validateRelease(commit, '1.0.0', checkout({ manifest: '1.0.0' }))).toContain('prerelease=false')
  })

  it('kennzeichnet nur das erste volle Release 0.1.0 im Titel als Early Access', () => {
    const title = (manifest: string) => validateRelease(commit, manifest, checkout({ manifest }))
    expect(title('0.1.0')).toContain(`title=Minimap 0.1.0 Early Access (${sha})\nprerelease=false`)
    expect(title('0.1.0-alpha.1')).not.toContain('Early Access')
    expect(title('0.1.1')).not.toContain('Early Access')
  })

  it.each(['alpha', 'alpha.1', 'beta', 'beta.2.test-3'])('akzeptiert den Vorabkanal %s', (suffix) => {
    const manifest = '1.0.0-' + suffix
    expect(validateRelease(commit, manifest, checkout({ manifest }))).toContain('prerelease=true')
  })

  it.each(['rc.2', 'Beta.2', '0', 'beta-test', 'betamax', 'preview.alpha'])('verwirft den Vorabkanal %s', (suffix) => {
    const manifest = '1.0.0-' + suffix
    expect(() => validateRelease(commit, manifest, checkout({ manifest }))).toThrow(/alpha und beta/)
  })

  it('verlangt denselben vollständigen Commit wie die aufgerufenen Workflows und seine Zugehörigkeit zu main', () => {
    expect(() => validateRelease(sha, version, checkout())).toThrow(/vollständigen/i)
    expect(() => validateRelease(commit, version, checkout({ head: '0'.repeat(40) }))).toThrow(/HEAD/)
    expect(() => validateRelease(commit, version, checkout({ base: '0'.repeat(40) }))).toThrow(/origin\/main/)
  })

  it.each(['v1.0.0', '1.0.0-rc.01', '1.0.0-', '1.01.3', '1.0.0+build', '1.0.0\nsha=1234567'])(
    'verwirft ungültige Release-Versionen (%j)',
    (invalid) => {
      expect(() => validateRelease(commit, invalid, checkout())).toThrow(/SemVer/)
    }
  )

  it.each([
    { version: '0.1.0', packages: { '': { version } } },
    { version, packages: { '': { version: '0.1.0' } } },
    { version, packages: {} },
    { version },
    { packages: { '': { version } } }
  ])('verlangt auch im Lockfile beide Versionsangaben am Commit (%j)', (lock) => {
    expect(() => validateRelease(commit, version, checkout({ lock }))).toThrow(/package-lock\.json/)
  })

  it('bricht bei einer anderen Paketversion oder einem vorhandenen Tag ab', () => {
    expect(() => validateRelease(commit, version, checkout({ manifest: '1.0.0' }))).toThrow(/package.json/)
    expect(() => validateRelease(commit, version, checkout({ tag: 'v' + version }))).toThrow(/existiert/)
  })
})

const windows = `Minimap-Setup-${version}-${sha}-x64.exe`
const linux = `Minimap-${version}-${sha}-x86_64.AppImage`
const names = [windows, windows + '.blockmap', linux, 'latest.yml', 'latest-linux.yml']
function build() {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-release-'))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
  for (const name of names) writeFileSync(join(folder, name), name)
  return { folder, sums: join(folder, 'SHA256SUMS.txt'), prepare: () => prepareRelease(folder, version, sha, repo) }
}

describe('Dateien und Text des Entwurfs', () => {
  it('berechnet SHA-256 für beide Installer, die Windows-Blockmap und beide Feeds', async () => {
    const { prepare, sums } = build()
    const notes = await prepare()
    expect(readFileSync(sums, 'utf8')).toBe(
      [...names]
        .sort()
        .map((name) => `${createHash('sha256').update(name).digest('hex')}  ${name}\n`)
        .join('')
    )
    for (const text of [
      version,
      sha,
      windows,
      linux,
      'SmartScreen',
      'Gatekeeper',
      'SHA256SUMS.txt',
      'Get-FileHash',
      'sha256sum',
      `gh attestation verify <file> --repo ${repo}`,
      `https://github.com/${repo}/blob/v${version}/docs/howto/update-recovery.md`,
      `https://github.com/${repo}/blob/v${version}/docs/howto/update-wiederherstellen.md`,
      "What's new"
    ])
      expect(notes).toContain(text)
  })

  it.each(names)('verweigert den Entwurf ohne %s', async (name) => {
    const { folder, sums, prepare } = build()
    rmSync(join(folder, name))
    await expect(prepare()).rejects.toThrow(name)
    expect(existsSync(sums)).toBe(false)
  })

  it('verwirft leere oder zusätzliche Dateien und überschreibt keine Prüfsummen', async () => {
    const { folder, sums, prepare } = build()
    writeFileSync(join(folder, linux), '')
    await expect(prepare()).rejects.toThrow(/leer/)
    writeFileSync(join(folder, linux), linux)
    writeFileSync(sums, 'alt')
    await expect(prepare()).rejects.toThrow(/unerwartete/)
    expect(readFileSync(sums, 'utf8')).toBe('alt')
  })

  it('verwirft ungeprüfte Eingaben auch beim Sammeln der Dateien', async () => {
    const { folder, sums } = build()
    await expect(prepareRelease(folder, version, commit, repo)).rejects.toThrow(/SHA/)
    await expect(prepareRelease(folder, version, sha, 'example')).rejects.toThrow(/GITHUB_REPOSITORY/)
    await expect(prepareRelease(folder, '1.2', sha, repo)).rejects.toThrow(/SemVer/)
    await expect(prepareRelease(folder, '1.0.0-rc.2', sha, repo)).rejects.toThrow(/alpha und beta/)
    expect(existsSync(sums)).toBe(false)
  })
})
