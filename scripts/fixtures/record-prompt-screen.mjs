// Nimmt auf, was das Terminal eines Anbieters zeigt, für die Erkennung seiner Eingabe
// (siehe docs/howto/eingabe-eines-anbieters.md). Du bedienst das Programm wie sonst; Strg+] schreibt die Aufnahme bis
// zu diesem Bild und beendet es. Das Skript tippt selbst nichts und ändert nichts am Anbieter.
//
// Aufruf: node scripts/fixtures/record-prompt-screen.mjs <Datei> [--text=<Auftrag>] [--name=<Session>] -- <Programm> [Argumente …]
// Beispiel: node scripts/fixtures/record-prompt-screen.mjs fixtures/prompt-screen/codex/leer.json -- codex
// `--text`: was beim Speichern in der Eingabe steht. `--name`: der Name der Session, wenn der Anbieter ihn zeigt.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { spawn } from 'node-pty'
import { stopsRecording } from './stop-key.mjs'

const [cols, rows] = [120, 30]
const windows = process.platform === 'win32'

const split = process.argv.indexOf('--')
const [program, ...args] = split < 0 ? [] : process.argv.slice(split + 1)
const { values, positionals } = parseArgs({
  args: process.argv.slice(2, split < 0 ? undefined : split),
  allowPositionals: true,
  options: { text: { type: 'string' }, name: { type: 'string' } }
})
const [target] = positionals
if (!program || !target || positionals.length !== 1) {
  console.error(
    'Aufruf: node scripts/fixtures/record-prompt-screen.mjs <Datei> [--text=<Auftrag>] [--name=<Session>] -- <Programm> [Argumente …]'
  )
  process.exit(2)
}
const file = resolve(target)

// Unter Windows ist das Programm oft ein `.cmd` von npm.
const version = execFileSync(program, ['--version'], { shell: windows, encoding: 'utf8' }).trim()
const terminal = windows
  ? spawn('cmd.exe', ['/c', program, ...args], { cols, rows, cwd: process.cwd() })
  : spawn(program, args, { cols, rows, cwd: process.cwd() })

const chunks = []
terminal.onData((data) => {
  chunks.push(data)
  process.stdout.write(data)
})
terminal.onExit(() => {
  process.stdin.setRawMode?.(false)
  console.log('\nBeendet, ohne Strg+] nicht gespeichert.')
  process.exit(1)
})

process.stdin.setRawMode?.(true)
process.stdin.setEncoding('utf8')
process.stdin.on('data', (data) => {
  if (!stopsRecording(String(data))) return terminal.write(data)
  const recording = { version, recorded: new Date().toISOString().slice(0, 10), platform: process.platform, ...values }
  mkdirSync(dirname(file), { recursive: true })
  // Ohne Überschreiben: Eine Aufnahme gehört zu ihrer Version.
  writeFileSync(file, `${JSON.stringify({ ...recording, cols, rows, chunks }, null, 2)}\n`, { flag: 'wx' })
  process.stdin.setRawMode?.(false)
  terminal.kill()
  console.log(`\n${file}: ${version}. Pfade, Namen und Konto vor dem Einchecken anonymisieren.`)
  process.exit(0)
})
