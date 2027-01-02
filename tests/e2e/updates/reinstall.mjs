/** Wiederherstellung im vorhandenen Testprofil. Nur die Programmdateien ersetzen. */
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  truncateSync,
  writeFileSync
} from 'node:fs'
import { randomUUID } from 'node:crypto'
import { dirname, join } from 'node:path'

function preserve(profile, controls, install) {
  const files = ['setting-values.json', 'environments.json', 'probe.txt'].map((name) => join(profile, name))
  const before = [...files, ...controls].map((file) => ({ file, bytes: readFileSync(file) }))
  install()
  for (const { file, bytes } of before) {
    assert.ok(bytes.equals(readFileSync(file)), 'Der Installer hat das Profil verändert')
  }
}

// Nur auf dem frischen GitHub-Rechner. Für den Installer zählt der tatsächliche
// Profilort auch dann, wenn die App für die Probe ein anderes userData nutzt.
function control(directory, controls) {
  mkdirSync(directory, { recursive: true })
  const file = join(directory, 'update-probe-' + randomUUID())
  writeFileSync(file, randomUUID(), { flag: 'wx' })
  controls.push(file)
}

async function repairWindows({ folder, profile, packages, exe, entry, verify }, controls) {
  const appData = process.env.APPDATA
  const local = process.env.LOCALAPPDATA
  assert.ok(appData && local)
  control(join(appData, 'Minimap'), controls)
  control(join(local, 'Minimap', 'Sandboxes'), controls)
  assert.equal(entry()?.values.DisplayVersion, '0.1.1')
  // Wie beim stillen Update, hier direkt gestartet, um den Fehlercode von NSIS zu prüfen.
  writeFileSync(join(folder, 'abort-after-swap'), 'ok')
  preserve(profile, controls, () => {
    const result = spawnSync(packages.new, ['--updated', '/S'], { timeout: 120000 })
    if (result.error) throw result.error
    assert.equal(result.status, 1)
    assert.ok(existsSync(join(folder, 'aborted-after-swap')))
  })
  assert.equal(entry()?.values.DisplayVersion, packages.target)
  await verify('after-swap')
  console.log('NSIS nach dem Austausch abgebrochen. Die neue Minimap.exe öffnet das vorhandene Projekt.')
  const archive = join(dirname(exe), 'resources', 'app.asar')
  const original = statSync(archive)
  assert.ok(original.isFile() && original.size > 0)
  // Node beachtet maxRetries nur mit recursive. Nach dem Beenden kann Windows die Datei noch kurz sperren.
  rmSync(archive, { recursive: true, maxRetries: 5, retryDelay: 200 })
  assert.ok(!existsSync(archive))
  preserve(profile, controls, () => execFileSync(packages.new, ['/S']))
  assert.equal(statSync(archive).size, original.size, 'Die Neuinstallation muss app.asar wiederherstellen')
  assert.equal(entry()?.values.DisplayVersion, packages.target)
}

export async function reinstall(options) {
  const { profile, packages, exe, verify } = options
  if (process.platform === 'win32') {
    assert.ok(process.env.GITHUB_ACTIONS === 'true' && process.env.RUNNER_ENVIRONMENT === 'github-hosted')
    const controls = []
    try {
      await repairWindows(options, controls)
    } finally {
      for (const file of controls) rmSync(file, { force: true })
    }
  } else {
    preserve(profile, [], () => {
      assert.ok(statSync(exe).size > 0)
      truncateSync(exe, 0)
      assert.equal(statSync(exe).size, 0)
      assert.ok(statSync(packages.new).size > 0)
      copyFileSync(packages.new, exe)
      execFileSync('cmp', ['--', packages.new, exe])
    })
  }
  await verify('reinstalled')
  console.log('Neuinstallation mit unveränderten Einstellungen und Projektliste. Gespeichertes Projekt geöffnet.')
}
