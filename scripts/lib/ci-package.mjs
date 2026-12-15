// Die reinen Teile des Paketbaus im Workflow (release-workflow/02): Version des
// Test-Builds, Aufruf von electron-builder, Name des abgelegten Pakets und sein
// Fund in dist/. Ergebnisse statt Ausnahmen: `{ problem }` mit deutscher Meldung.

const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/
const SHA = /^[0-9A-Za-z]{1,40}$/
const FLAGS = new Set(['--version', '--run', '--sha', '--out'])

/** Je System: was electron-builder baut, woran das Paket in dist/ zu erkennen ist und wie es abgelegt heißt. */
const TARGETS = {
  win32: {
    builder: ['--win', 'nsis', '--x64'],
    extension: '.exe',
    fileName: (version, sha) => `Minimap-Setup-${version}-${sha}-x64.exe`
  },
  darwin: {
    builder: ['--mac', 'zip', '--arm64'],
    extension: '.zip',
    fileName: (version, sha) => `Minimap-${version}-${sha}-arm64-mac.zip`
  },
  linux: {
    builder: ['--linux', 'AppImage', '--x64'],
    extension: '.AppImage',
    fileName: (version, sha) => `Minimap-${version}-${sha}-x86_64.AppImage`
  }
}

/** Die Version des Test-Builds: `<Version aus package.json>-ci.<Laufnummer>`. */
export function ciVersion(packageVersion, runNumber) {
  if (!SEMVER.test(String(packageVersion)))
    return { problem: `Die Version aus package.json ist kein SemVer: ${packageVersion}` }
  if (!/^\d+$/.test(String(runNumber ?? ''))) return { problem: `Die Laufnummer ist keine ganze Zahl: ${runNumber}` }
  return { version: `${packageVersion}-ci.${Number(runNumber)}` }
}

/**
 * Liest `--version <v> | --run <n>`, `--sha <kurzer SHA>` und `[--out <Ordner>]`.
 * Mit `--run` kommt die Version aus `packageVersion` und der Laufnummer.
 */
export function parseCiArgs(argv, packageVersion) {
  const flags = readFlags(argv)
  if ('problem' in flags) return flags
  const version = versionFrom(flags, packageVersion)
  if ('problem' in version) return version
  if (!SHA.test(flags['--sha'] ?? '')) return { problem: `Der kurze SHA fehlt oder ist ungültig: ${flags['--sha']}` }
  return { version: version.version, sha: flags['--sha'], out: flags['--out'] ?? 'artifacts/pakete' }
}

function readFlags(argv) {
  const flags = {}
  for (let i = 0; i < argv.length; i += 2) {
    const [flag, value] = [argv[i], argv[i + 1]]
    if (!FLAGS.has(flag)) return { problem: `Unbekannte Angabe: ${flag}` }
    if (value === undefined || value.startsWith('--')) return { problem: `${flag} braucht einen Wert.` }
    flags[flag] = value
  }
  return flags
}

function versionFrom(flags, packageVersion) {
  const given = flags['--version']
  if ((given === undefined) === (flags['--run'] === undefined))
    return { problem: 'Genau eins von --version <Version> und --run <Laufnummer> angeben.' }
  if (given === undefined) return ciVersion(packageVersion, flags['--run'])
  return SEMVER.test(given) ? { version: given } : { problem: `Die Version ist kein SemVer: ${given}` }
}

/** Die Argumente für electron-builder: nur das Paket zum Installieren, Version nur für den Bau, nichts veröffentlichen. */
export function builderArgs(platform, version) {
  const target = TARGETS[platform]
  if (!target) return undefined
  return [...target.builder, '--publish', 'never', `-c.extraMetadata.version=${version}`]
}

/** Der Name, unter dem das Paket abgelegt wird: mit Version und kurzem SHA, ohne Leerzeichen. */
export function packageFileName(platform, version, sha) {
  return TARGETS[platform].fileName(version, sha)
}

/** Das gebaute Paket unter den Dateinamen in dist/: die Endung des Systems und genau diese Version. */
export function builtPackage(names, platform, version) {
  const { extension } = TARGETS[platform]
  const exact = new RegExp(`(?<![0-9.])${version.replaceAll('.', '\\.')}(?![0-9])`)
  const found = names.filter((name) => name.endsWith(extension) && exact.test(name))
  if (found.length === 1) return { name: found[0] }
  if (found.length === 0) return { problem: `In dist/ liegt kein ${extension}-Paket mit Version ${version}.` }
  return { problem: `In dist/ liegen mehrere ${extension}-Pakete mit Version ${version}: ${found.join(', ')}` }
}
