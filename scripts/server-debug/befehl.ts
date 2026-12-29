// npm run server:debug -- stand | lauschen | messen | auswerten
// Dockt von außen an den laufenden Minimap-Server (oder die App) an: Protokoll und Werte des Prozesses. Liest nur; das
// Einzige, was es schreibt, ist eine Messung unter artifacts/logs/. Anleitung: docs/howto/server-debuggen.md.
// Exit 0, 1 wenn nichts zu lesen ist oder der Server beim Messen fehlte, 2 bei falschem Aufruf.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { callFrom, profileFolder, USAGE, type Call } from './aufruf.ts'
import { measurementText, reportText, stepText } from './ausgabe.ts'
import { followLog } from './folgen.ts'
import { measurementIn, measurementOf, stepper, type Step } from './messung.ts'
import { entriesIn, entryIn, lastStart, reportOf, stallIn, type LogEntry } from './protokoll.ts'
import { readServer } from './prozess.ts'
import { createWatch, LIMITS } from './waechter.ts'

const STEP_MS = 5_000
const LOOK_MS = 2_000
const root = resolve(import.meta.dirname, '../..')
/** `npm run` wechselt in den Ordner des Pakets; Pfade meint der Nutzer von dort, wo er tippt. */
const from = (path: string): string => resolve(process.env['INIT_CWD'] ?? process.cwd(), path)

const NO_VALUES = 'Werte des Prozesses gibt es nur unter Linux; es bleibt das Protokoll.'

function logOf(folder: string): LogEntry[] {
  const files = ['main.previous.log', 'main.log'].map((name) => join(folder, name)).filter(existsSync)
  return files.flatMap((file) => entriesIn(readFileSync(file, 'utf8')))
}

/** Der Stand, mit dem die App zuletzt startete, etwa `0.1.0+<commit>`. */
function versionOf(profile: string): string {
  try {
    const { stand } = JSON.parse(readFileSync(join(profile, 'last-stand.json'), 'utf8')) as { stand?: unknown }
    return typeof stand === 'string' ? stand : 'unbekannt'
  } catch {
    return 'unbekannt'
  }
}

async function showState({ profile }: Call, logs: string): Promise<number> {
  const step = stepper()
  const first = readServer(profile)
  if ('value' in first) {
    step(Date.now(), first)
    await sleep(LOOK_MS)
    const now = readServer(profile)
    console.log(`Server läuft, Prozess ${first.value.pid}, Stand ${versionOf(profile)}`)
    if ('value' in now) console.log(stepText(step(Date.now(), now)))
  } else console.log(first.reason === 'not-running' ? 'Kein Server läuft auf diesem Profil.' : NO_VALUES)
  const entries = logOf(logs)
  const start = lastStart(entries)
  console.log(reportText(reportOf(entries, start), start))
  return 0
}

async function listen({ profile, minutes, once, stallMs }: Call, logs: string): Promise<number> {
  const watch = createWatch({ ...LIMITS, stallMs })
  const added = followLog(logs)
  const step = stepper()
  const until = Date.now() + minutes * 60_000
  let nextStep = 0
  const isMeasurable = !('reason' in readServer(profile) && process.platform !== 'linux')
  console.log(`LAUSCHT ${profile}, höchstens ${minutes} Minuten${isMeasurable ? '' : `. ${NO_VALUES}`}`)
  while (Date.now() < until) {
    const said = added().flatMap((line) => {
      const entry = entryIn(line)
      return (entry && watch.heard(entry)) ?? []
    })
    if (isMeasurable && Date.now() >= nextStep) {
      nextStep = Date.now() + STEP_MS
      said.push(...watch.saw(step(Date.now(), readServer(profile))))
    }
    for (const line of said) console.log(line)
    if (once && said.length) return 0
    await sleep(Math.min(LOOK_MS, Math.max(0, until - Date.now())))
  }
  console.log('ENDE DER ZEIT')
  return 0
}

async function measure({ profile, minutes, compare }: Call, logs: string): Promise<number> {
  const earlier = compare === undefined ? undefined : measurementIn(readFileSync(from(compare), 'utf8'))
  if (compare !== undefined && !earlier) {
    console.error(`${compare} ist keine Messung.`)
    return 2
  }
  const state = readServer(profile)
  if ('reason' in state) {
    console.error(state.reason === 'not-running' ? 'Kein Server läuft auf diesem Profil.' : NO_VALUES)
    return 1
  }
  const step = stepper()
  const steps: Step[] = []
  const added = followLog(logs)
  const stalls: { ms: number }[] = []
  const hear = (): void => {
    stalls.push(
      ...added()
        .flatMap((line) => entryIn(line) ?? [])
        .flatMap((entry) => stallIn(entry) ?? [])
    )
  }
  const start = Date.now()
  step(start, state)
  while (Date.now() < start + minutes * 60_000) {
    await sleep(STEP_MS)
    steps.push(step(Date.now(), readServer(profile)))
    hear()
  }
  const measured = measurementOf(steps, stalls, { from: start, to: Date.now() })
  const folder = join(root, 'artifacts/logs')
  mkdirSync(folder, { recursive: true })
  const file = join(folder, `server-messung-${new Date(start).toISOString().replaceAll(/[:.]/g, '-')}.json`)
  writeFileSync(file, JSON.stringify({ ...measured, stand: versionOf(profile) }, undefined, 2) + '\n')
  console.log(`${measurementText(measured, earlier)}\n\nGespeichert: ${relative(process.cwd(), file)}`)
  return measured.away > 0 ? 1 : 0
}

async function run(call: Call): Promise<number> {
  const logs = join(call.profile, 'logs')
  if (!existsSync(logs)) {
    console.error(`Kein Protokoll unter ${logs}. Anderes Profil: --profil=<ordner>`)
    return 1
  }
  if (call.command === 'lauschen') return listen(call, logs)
  if (call.command === 'messen') return measure(call, logs)
  if (call.command === 'stand') return showState(call, logs)
  const entries = logOf(logs)
  const since = call.since ?? lastStart(entries)
  console.log(reportText(reportOf(entries, since), since))
  return 0
}

const call = callFrom(process.argv.slice(2), profileFolder(process.platform, process.env), Date.now())
if (call) process.exitCode = await run({ ...call, profile: from(call.profile) })
else {
  console.error(USAGE)
  process.exitCode = 2
}
