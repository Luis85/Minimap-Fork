// Baut das Addon für das Job-Objekt je Terminal (terminal/25, ADR 0018) und legt
// es als Prebuild nach native/job-object/prebuilds/win32-x64/. Nur unter Windows
// mit den Build Tools von Visual Studio. Das Addon nutzt nur Node-API: Dieselbe
// Datei läuft unter Node und Electron, ohne Bau gegen die Header von Electron.
//
// `npm run native:job-object`
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'win32') {
  console.error('Das Job-Objekt gibt es nur unter Windows.')
  process.exit(1)
}
const root = resolve(import.meta.dirname, '..', '..')
const addon = join(root, 'native', 'job-object')
const gyp = fileURLToPath(import.meta.resolve('node-gyp/bin/node-gyp.js'))
const prebuild = 'prebuilds/win32-x64/job_object.node'

// Vor dem Ersetzen den geprüften Stand für lokale Installationen sichern
// (terminal/58, Nachweis und Grenzen in ADR 0018). Lokal darf man neu bauen.
if (process.env.GITHUB_ACTIONS === 'true') {
  const verified = {
    'binding.gyp': 'e03f7b0ed80bd834277e79a51379eb2d7be372cbf93f9bcb9a5beb6fa56b0cb5',
    'src/job_object.cc': 'b4edabfe23c9dce02134eeb7f524d22818ac5b9b8bfe7d187ca52ea5185804e7',
    [prebuild]: 'b3323848fb5c460c35dedcb8bd0eb0926aa556bf230cc806b4d16458ef926e4c'
  }
  for (const [file, hash] of Object.entries(verified)) {
    const bytes = readFileSync(join(addon, file))
    if (createHash('sha256').update(bytes).digest('hex') !== hash) {
      console.error(`${file} hat sich geändert. Lokalen Prebuild neu prüfen (ADR 0018, terminal/58).`)
      process.exit(1)
    }
  }
}

execFileSync(process.execPath, [gyp, 'rebuild', '--arch=x64'], { cwd: addon, stdio: 'inherit' })
const built = join(addon, 'build', 'Release', 'job_object.node')
const target = join(addon, prebuild)
mkdirSync(dirname(target), { recursive: true })
copyFileSync(built, target)
if (!readFileSync(target).equals(readFileSync(built))) {
  console.error('Der Prebuild für die Terminals weicht vom Neubau ab.')
  process.exit(1)
}
console.log(`Prebuild in ${target}`)
