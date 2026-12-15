// Windows im Workflow (release-workflow/02, Entscheidungen 5 und 6): Den
// Installer still installieren, die installierte App prüfen und starten, still
// deinstallieren und prüfen, dass Programmordner und Eintrag in der Registry
// weg sind, Benutzerdaten aber bleiben. Die Urteile stehen in win-install.mjs.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { ciFail, packageScript, report, step } from './ci-steps.mjs'
import {
  installProblems,
  minimapUninstall,
  quietUninstall,
  uninstallEntries,
  uninstallProblems
} from './win-install.mjs'

/** Ein Ordner aus der Umgebung; fehlt er, zeigen die Pfade ins Leere und die Prüfungen schlagen an. */
const envDir = (name) => process.env[name] ?? ''

const UNINSTALL_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall'
/** Das Deinstallationsprogramm kopiert sich nach %TEMP% und kehrt sofort zurück; so lange darf es dauern. */
const UNINSTALL_TIMEOUT = 120_000

function minimapEntry() {
  const read = spawnSync('reg', ['query', UNINSTALL_KEY, '/s'], { encoding: 'utf8' })
  return minimapUninstall(uninstallEntries(read.stdout ?? ''))
}

/** Verknüpfungen, wie electron-builder sie pro Benutzer anlegt (`shortcutName` ist productName). */
function shortcuts() {
  const startMenu = join(envDir('APPDATA'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Minimap.lnk')
  const desktop = join(envDir('USERPROFILE'), 'Desktop', 'Minimap.lnk')
  return { startMenu: existsSync(startMenu), desktop: existsSync(desktop) }
}

async function gone(dir) {
  const end = Date.now() + UNINSTALL_TIMEOUT
  while (existsSync(dir) && Date.now() < end) await pause(1000)
  return !existsSync(dir)
}

/**
 * Legt in den Benutzerdaten (`%APPDATA%\Minimap`, userData von Electron) eine
 * Datei an, die das Deinstallieren überstehen muss. Gibt das Aufräumen zurück.
 */
function markUserData() {
  const dir = join(envDir('APPDATA'), 'Minimap')
  const existed = existsSync(dir)
  const marker = join(dir, 'ci-benutzerdaten.txt')
  mkdirSync(dir, { recursive: true })
  writeFileSync(marker, 'Muss das Deinstallieren überstehen.\n')
  const clean = () => rmSync(existed ? marker : dir, { recursive: true, force: true })
  return { kept: () => existsSync(marker), clean }
}

export async function verifyWindows(installer) {
  step('Installer still ausführen (/S)', installer, ['/S'])
  const uninstall = quietUninstall(minimapEntry())
  if ('problem' in uninstall) ciFail(uninstall.problem)
  console.log(`Installiert in ${uninstall.dir}`)
  report(installProblems(shortcuts()))
  packageScript('Installierte App prüfen', 'check-win-package.mjs', [uninstall.dir])
  packageScript('Installierte App starten', 'smoke-win-package.mjs', [uninstall.dir])
  const userData = markUserData()
  step('Still deinstallieren', uninstall.program, uninstall.args)
  const dirLeft = !(await gone(uninstall.dir))
  const found = { dirLeft, entryLeft: minimapEntry() !== undefined, userDataKept: userData.kept() }
  userData.clean()
  report(uninstallProblems(found))
  console.log('Installiert, geprüft, gestartet und still deinstalliert; Benutzerdaten blieben.')
}
