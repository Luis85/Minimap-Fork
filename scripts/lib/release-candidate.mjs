/** Vollständiger Release-Entwurf für Windows und Linux (release-workflow/04). Keine Änderung an Git oder GitHub. */
import { createHash } from 'node:crypto'
import { createReadStream, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { isReleaseVersion } from '../../src/shared/releases/version.ts'
import { packageFileName } from './ci-package.mjs'

function checkVersion(version) {
  if (!isReleaseVersion(version)) throw new Error('Die Version muss SemVer ohne v und ohne Build-Metadaten sein.')
  // GitHubProvider wählt den Kanal anhand des ersten SemVer-Vorabbezeichners.
  const separator = version.indexOf('-')
  if (separator < 0) return
  const channel = version.slice(separator + 1).split('.', 1)[0]
  if (channel !== 'alpha' && channel !== 'beta')
    throw new Error('Der Updater unterstützt für Vorabversionen nur die Kanäle alpha und beta.')
}

/** Das Checkout enthält die ganze Geschichte, origin/main und die Tags. Die aufgerufenen Workflows prüfen HEAD. */
export function validateRelease(commit, version, git) {
  checkVersion(version)
  if (!/^[0-9a-f]{40}$/i.test(commit)) throw new Error('Vollständigen Commit-SHA angeben.')
  const sha = commit.toLowerCase()
  if (git('rev-parse', '--verify', 'HEAD') !== sha) throw new Error('Der Commit stimmt nicht mit HEAD überein.')
  if (git('merge-base', sha, 'refs/remotes/origin/main') !== sha)
    throw new Error('Der Commit liegt nicht in origin/main.')
  if (JSON.parse(git('show', sha + ':package.json')).version !== version)
    throw new Error('Die eingegebene Version stimmt nicht mit package.json am Commit überein.')
  const lock = JSON.parse(git('show', sha + ':package-lock.json'))
  if (lock?.version !== version || lock.packages?.['']?.version !== version)
    throw new Error('Die Version muss in package-lock.json am Commit oben und im Wurzelpaket übereinstimmen.')
  if (git('tag', '--list', 'v' + version)) throw new Error(`Der Tag v${version} existiert bereits.`)
  const short = sha.slice(0, 7)
  return `kind=release
version=${version}
sha=${short}
title=Minimap ${version}${version === '0.1.0' ? ' Early Access' : ''} (${short})
prerelease=${version.includes('-')}
`
}

/** Der Bau hat die Feed-Daten geprüft (copyUpdateFiles). Hier muss genau der ganze Satz ankommen. */
export async function prepareRelease(folder, version, sha, repo) {
  checkVersion(version)
  if (!/^[a-f0-9]{7}$/.test(sha)) throw new Error('Der kurze Commit-SHA muss sieben Hexziffern haben.')
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('GITHUB_REPOSITORY muss Besitzer/Name enthalten.')
  const windows = packageFileName('win32', version, sha)
  const linux = packageFileName('linux', version, sha)
  // Beim AppImage steht die Blockmap am Ende des Pakets.
  const names = [windows, windows + '.blockmap', linux, 'latest.yml', 'latest-linux.yml'].sort()
  const entries = readdirSync(folder, { withFileTypes: true })
  const files = new Set(entries.filter((entry) => entry.isFile()).map((entry) => entry.name))
  for (const name of names) {
    if (!files.has(name) || statSync(join(folder, name)).size === 0)
      throw new Error(`Release-Datei fehlt oder ist leer: ${name}`)
  }
  if (entries.length !== names.length) throw new Error('Der Ordner enthält unerwartete Release-Dateien.')
  const lines = []
  for (const name of names) {
    const hash = createHash('sha256')
    for await (const chunk of createReadStream(join(folder, name))) hash.update(chunk)
    lines.push(`${hash.digest('hex')}  ${name}\n`)
  }
  writeFileSync(join(folder, 'SHA256SUMS.txt'), lines.join(''), { flag: 'wx' })
  return `# Minimap ${version}

Built from commit [\`${sha}\`](https://github.com/${repo}/commit/${sha}).

## What's new

<!-- Describe the changes and any upgrade steps before publishing. -->

## Downloads

- Windows x64 — \`${windows}\` installs for the current user.
- Linux x64 — make \`${linux}\` executable with \`chmod +x ${linux}\` and run it.

These packages are unsigned. Windows SmartScreen may warn you when you run the installer. Verify your download first. This release has no macOS package, so Gatekeeper does not apply.

If an update fails, [restore Minimap without losing your work](https://github.com/${repo}/blob/v${version}/docs/howto/update-recovery.md) ([Deutsch](https://github.com/${repo}/blob/v${version}/docs/howto/update-wiederherstellen.md)).

## Verify your download

Save \`SHA256SUMS.txt\` beside your download.

- Windows PowerShell — run \`Get-FileHash .\\${windows} -Algorithm SHA256\` and compare the hash with the matching line in \`SHA256SUMS.txt\`.
- Linux — run \`sha256sum --check --ignore-missing SHA256SUMS.txt\` and look for \`OK\` beside your file.

Use the [GitHub CLI](https://cli.github.com/) to verify that GitHub Actions built the file in \`${repo}\`. Replace \`<file>\` with the downloaded filename.

\`\`\`
gh attestation verify <file> --repo ${repo}
\`\`\`

The attestation verifies the build's origin. It does not replace code signing.
`
}
