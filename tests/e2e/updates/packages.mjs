import { execFileSync } from 'node:child_process'
import { accessSync, copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { cleanup } from './evidence.mjs'
import { parse, stringify } from 'yaml'
import { builderArgs, packageFileName } from '../../../scripts/lib/ci-package.mjs'
import { copyUpdateFiles } from '../../../scripts/lib/update-files.mjs'

const platform = process.platform
const sha = 'abcdef01'
const target = '0.1.2'

// Nur das neue Windows-Testpaket kennt diese Datei. customInit läuft im echten Installer vor
// dem Austausch. Die umbenannte Datei belegt die Übergabe, auch wenn NSIS sofort wieder endet.
function abortableInstaller(folder) {
  const include = join(folder, 'abort.nsh')
  const path = folder.replaceAll('$', () => '$$')
  writeFileSync(
    include,
    `
!macro customInit
  IfFileExists "${path}\\hold-installer" 0 checkAbort
  Rename "${path}\\hold-installer" "${path}\\installer-running"
  StrCpy $R0 1200
  waitForProbe:
    IfFileExists "${path}\\stop-installer" finishProbe
    Sleep 100
    IntOp $R0 $R0 - 1
    IntCmp $R0 0 finishProbe finishProbe waitForProbe
  finishProbe:
  Rename "${path}\\installer-running" "${path}\\installer-ended"
  SetErrorLevel 1
  Quit
  checkAbort:
  IfFileExists "${path}\\abort-installer" 0 proceedWithUpdate
  Rename "${path}\\abort-installer" "${path}\\aborted"
  SetErrorLevel 1
  Quit
  proceedWithUpdate:
!macroend

; Nach Kopie, Registrierung und Verknüpfungen, noch vor dem Start der neuen App.
!macro customInstall
  IfFileExists "${path}\\abort-after-swap" 0 finishInstallProbe
  Rename "${path}\\abort-after-swap" "${path}\\aborted-after-swap"
  SetErrorLevel 1
  Quit
  finishInstallProbe:
!macroend
`
  )
  return include
}

/** Eine Kopie der Baukonfiguration im temporären Ordner. Kein Umschalter im Produkt. */
export async function buildPackages({ folder, profile, project, url }) {
  const config = parse(readFileSync('electron-builder.yml', 'utf8'))
  config.publish = { provider: 'generic', url, useMultipleRangeRequest: false }
  // Unveränderter Ausschnitt aus https://github.com/MichaelKayos/Minimap/releases.atom,
  // Eintrag v0.1.0-beta.9, content nach dem XML-Lesen. Der Test selbst bleibt offline.
  config.releaseInfo = { releaseNotes: readFileSync(join(import.meta.dirname, 'beta-9.txt'), 'utf8') }
  const { main } = JSON.parse(readFileSync('package.json', 'utf8'))
  accessSync(main)
  const entry = 'out/main/update-probe.mjs'
  const processes = 'out/main/update-process.mjs'
  const setup = 'out/main/probe.json'
  const packages = { local: '', old: '', new: '' }
  try {
    copyFileSync(join(import.meta.dirname, 'probe.mjs'), entry)
    copyFileSync(join(import.meta.dirname, 'update-process.mjs'), processes)
    for (const stage of ['local', 'old', 'new']) {
      const version = stage === 'new' ? target : '0.1.1'
      const output = join(folder, stage + '-build')
      const file = join(folder, stage + '.yml')
      if (stage === 'new' && platform === 'win32') config.nsis.include = abortableInstaller(folder)
      config.directories.output = output
      writeFileSync(file, stringify(config))
      writeFileSync(setup, JSON.stringify({ folder, profile, project, stage, target, main }))
      const command = builderArgs(platform, version, sha)
      if (!command) throw new Error('Unbekannte Plattform: ' + platform)
      const args = command.filter((arg) => stage !== 'local' || !arg.includes('minimapRelease'))
      execFileSync(
        process.execPath,
        [resolve('node_modules/electron-builder/cli.js'), ...args, '--config', file, '-c.extraMetadata.main=' + entry],
        { stdio: 'inherit' }
      )
      const name = packageFileName(platform, version, sha)
      const dir = join(folder, stage + '-feed')
      mkdirSync(dir)
      packages[stage] = join(dir, name)
      copyFileSync(join(output, name), packages[stage])
      copyUpdateFiles(output, dir, platform, version, name)
      rmSync(output, { recursive: true, force: true })
    }
  } finally {
    await cleanup(() => rmSync(entry, { force: true }))
    await cleanup(() => rmSync(processes, { force: true }))
    await cleanup(() => rmSync(setup, { force: true }))
  }
  return { ...packages, target }
}
