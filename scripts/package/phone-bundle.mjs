// Baut die Handyseite von Remote Control (vite.config.phone.ts) in die genannten Ordner, ohne Angabe nach out/phone.
// Läuft nach electron-vite (`build`, `build:e2e`) und vor dem Dev-Lauf (`dev`, scripts/dev/live.mjs).
//
// `node scripts/package/phone-bundle.mjs [<Ordner> …]`
import { cpSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build } from 'vite'

const root = resolve(import.meta.dirname, '..', '..')
const [first = 'out/phone', ...copies] = process.argv.slice(2)
// Unter Windows kann ein Ziel auf einem anderen Laufwerk liegen, dann ist es ein ganzer Pfad.
const outDir = resolve(root, first)
await build({ configFile: join(root, 'vite.config.phone.ts'), logLevel: 'warn', build: { outDir } })
for (const copy of copies) {
  const target = resolve(root, copy)
  rmSync(target, { recursive: true, force: true })
  cpSync(outDir, target, { recursive: true })
}
