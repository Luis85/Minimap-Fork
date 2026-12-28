// Baut im Workflow pakete.yml das Paket des Systems, auf dem es läuft, legt es
// ab und prüft, was Nutzer bekommen (release-workflow/02, Entscheidungen 4 bis 7).
// Läuft nach `npm ci`, unter Windows nach `npm run native:job-object`.
//
// node scripts/package/ci-package.mjs --version <Version> --sha <kurzer SHA> [--out <Ordner>]
//   --version  die Version des Pakets; im Workflow aus ci-version.mjs, von Hand etwa 0.1.0-ci.0
//   --sha      kurzer Commit-SHA für den Dateinamen
//   --out      Ordner für das Paket, Standard artifacts/pakete
//
// Die Version gilt nur für den Bau (`-c.extraMetadata.version`); package.json bleibt unverändert.
//   Windows: NSIS-Installer x64  → Minimap-Setup-<Version>-<SHA>-x64.exe, still installiert, geprüft, deinstalliert
//   macOS:   .zip für arm64      → Minimap-<Version>-<SHA>-arm64-mac.zip, mit ditto entpackt, geprüft, gestartet
//   Linux:   AppImage x64        → Minimap-<Version>-<SHA>-x86_64.AppImage, entpackt geprüft, als AppImage gestartet
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import updater from 'electron-updater/package.json' with { type: 'json' }
import { builderArgs, builtPackage, packageFileName, parseCiArgs } from '../lib/ci-package.mjs'
import { ciFail, npmRun, packageScript, step } from '../lib/ci-steps.mjs'
import { copyUpdateFiles } from '../lib/update-files.mjs'
import { verifyPackage } from '../lib/ci-verify.mjs'

const root = resolve(import.meta.dirname, '..', '..')
const { platform } = process
const options = parseCiArgs(process.argv.slice(2))
if ('problem' in options) ciFail(options.problem)
const release = process.env.MINIMAP_RELEASE_BUILD === 'github'
if (release && updater.version !== '7.0.0-alpha.17')
  ciFail('Der Release-Bau erwartet electron-updater 7.0.0-alpha.17 für electron-builder 27.0.0-alpha.17.')
const args = builderArgs(platform, options.version, release ? options.sha : undefined)
if (!args) ciFail(`Für ${platform} baut der Workflow kein Paket.`)
console.log(`Paket ${options.version} (${options.sha}) für ${platform}`)

npmRun('Oberfläche und Hauptprozess bauen', 'build')
npmRun('Inbox-Programm bauen', 'build:inbox')
npmRun('CLI minimap bauen', 'build:cli')
packageScript('Lizenzen sammeln', 'licenses.mjs', [])
const builder = join(root, 'node_modules', 'electron-builder', 'cli.js')
step('Paket bauen (electron-builder)', process.execPath, [builder, ...args], { cwd: root })

const built = builtPackage(readdirSync(join(root, 'dist')), platform, options.version)
if ('problem' in built) ciFail(built.problem)
const out = resolve(root, options.out)
mkdirSync(out, { recursive: true })
const name = packageFileName(platform, options.version, options.sha)
const target = join(out, name)
copyFileSync(join(root, 'dist', built.name), target)
if (release) copyUpdateFiles(join(root, 'dist'), out, platform, options.version, name)
console.log(`\nAbgelegt: ${target}`)

await verifyPackage[platform](target)
console.log(`\nPaket ${target} gebaut, abgelegt und geprüft.`)
