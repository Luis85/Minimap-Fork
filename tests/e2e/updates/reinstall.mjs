/** Wiederherstellung im vorhandenen Testprofil. Nur die Programmdateien ersetzen. */
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

function preserve(profile, install) {
  const files = ['setting-values.json', 'environments.json', 'probe.txt'].map((name) => join(profile, name))
  const before = files.map((file) => ({ file, bytes: readFileSync(file) }))
  install()
  for (const { file, bytes } of before) {
    assert.ok(bytes.equals(readFileSync(file)), 'Der Installer hat das Profil verändert')
  }
}

export async function reinstall({ folder, profile, packages, exe, entry, verify }) {
  if (process.platform === 'win32') {
    assert.equal(entry()?.values.DisplayVersion, '0.1.1')
    // Wie beim stillen Update, hier direkt gestartet, um den Fehlercode von NSIS zu prüfen.
    writeFileSync(join(folder, 'abort-after-swap'), 'ok')
    preserve(profile, () => {
      const result = spawnSync(packages.new, ['--updated', '/S'], { timeout: 120000 })
      if (result.error) throw result.error
      assert.equal(result.status, 1)
      assert.ok(existsSync(join(folder, 'aborted-after-swap')))
    })
    assert.equal(entry()?.values.DisplayVersion, packages.target)
    await verify('after-swap')
    console.log('NSIS nach dem Austausch abgebrochen. Die neue Minimap.exe öffnet das vorhandene Projekt.')
    preserve(profile, () => execFileSync(packages.new, ['/S']))
    assert.equal(entry()?.values.DisplayVersion, packages.target)
  } else {
    preserve(profile, () => {
      rmSync(exe)
      copyFileSync(packages.new, exe)
      execFileSync('cmp', ['--', packages.new, exe])
    })
  }
  await verify('reinstalled')
  console.log('Neuinstallation mit unveränderten Einstellungen und Projektliste. Gespeichertes Projekt geöffnet.')
}
