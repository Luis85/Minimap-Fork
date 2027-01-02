// npm run server:debug -- stand | lauschen | messen | auswerten
// Dockt von außen an den laufenden Minimap-Server (oder die App) an: Protokoll und Werte des Prozesses. Liest nur; das
// Einzige, was es schreibt, ist eine Messung unter artifacts/logs/. Anleitung: docs/howto/server-debuggen.md.
// Exit 0, 1 wenn nichts zu lesen ist oder der Server beim Messen fehlte, 2 bei falschem Aufruf.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { callFrom, profileFolder, USAGE } from './aufruf.ts'
import { measurementText, reportText } from './ausgabe.ts'
import { measurementIn, type Measurement } from './messung.ts'
import { entriesIn, lastStart, reportOf, type LogEntry } from './protokoll.ts'
import { readServer } from './prozess.ts'
import { MISSING, sessionOn } from './sitzung.ts'

const root = resolve(import.meta.dirname, '../..')
/** `npm run` wechselt in den Ordner des Pakets; Pfade meint der Nutzer von dort, wo er tippt. */
const from = (path: string): string => resolve(process.env['INIT_CWD'] ?? process.cwd(), path)

/** Endet mit einer Meldung, ohne Stacktrace. */
function refuse(message: string, code: 1 | 2): never {
  console.error(message)
  process.exit(code)
}

const call =
  callFrom(process.argv.slice(2), profileFolder(process.platform, process.env), Date.now()) ?? refuse(USAGE, 2)
const profile = from(call.profile)
const logs = join(profile, 'logs')
if (!existsSync(logs)) refuse(`Kein Protokoll unter ${logs}. Anderes Profil: --profil=<ordner>`, 1)

/** Eine Datei als Text; leer, wenn es sie nicht gibt. */
function textOf(path: string): string {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return ''
  }
}
const logged = (): LogEntry[] =>
  ['main.previous.log', 'main.log'].flatMap((name) => entriesIn(textOf(join(logs, name))))
/** Der Stand, mit dem die App zuletzt startete, etwa `0.1.0+<commit>`. */
const version = (): string => /"stand":\s*"([^"]+)"/.exec(textOf(join(profile, 'last-stand.json')))?.[1] ?? 'unbekannt'

/** Legt die Messung ab und nennt den Ort. */
function save(measured: Measurement): string {
  const folder = join(root, 'artifacts/logs')
  mkdirSync(folder, { recursive: true })
  const name = `server-messung-${new Date(measured.from).toISOString().replaceAll(/[:.]/g, '-')}.json`
  writeFileSync(join(folder, name), JSON.stringify({ ...measured, stand: version() }, undefined, 2) + '\n')
  return relative(process.cwd(), join(folder, name))
}

const session = sessionOn({ logs, read: () => readServer(profile), now: Date.now, sleep, print: console.log })
const { compare } = call
switch (call.command) {
  case 'stand':
    await session.showState(version(), logged())
    break
  case 'lauschen':
    await session.listen(call)
    break
  case 'messen': {
    const earlier = compare && (measurementIn(textOf(from(compare))) ?? refuse(`${compare} ist keine Messung.`, 2))
    const result = await session.measure(call.minutes)
    if ('reason' in result) refuse(MISSING[result.reason], 1)
    console.log(`${measurementText(result.value, earlier || undefined)}\n\nGespeichert: ${save(result.value)}`)
    process.exitCode = result.value.away > 0 ? 1 : 0
    break
  }
  case 'auswerten': {
    const entries = logged()
    const since = call.since ?? lastStart(entries)
    console.log(reportText(reportOf(entries, since), since))
  }
}
