// Speichergrenze für schwere Befehle auf einem kleinen Linux-Rechner (remote-control/329). Ein Agent startet sie in der
// laufenden App; ohne Grenze nahm `tsgolint` (typbasiertes oxlint) dem Rechner allen Speicher, und die App endete mit. In
// einem eigenen Scope von systemd trifft es nur den Befehl selbst. Die Sessions der Nutzer bleiben, wie sie sind.
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { freemem, totalmem } from 'node:os'
import { isSmallMachine } from './machine-queue.mjs'

const MB = 1024 ** 2

/** So viel bleibt vom freien Speicher übrig, während der Befehl läuft. */
const RESERVE_MB = 1024
/** Weniger hilft niemandem: Dann scheitert der Befehl gleich, mit dem Grund. */
const LEAST_MB = 1024

/**
 * Höchstens drei Fünftel des Speichers und nie mehr, als gerade frei ist: Der Rest bleibt der App, dem Schreibtisch und den
 * Agenten. Mit festen drei Fünfteln neben der App ging dem Rechner bei `check:push` noch einmal der Speicher aus.
 */
export const limitMb = (totalBytes, freeBytes) =>
  Math.max(LEAST_MB, Math.floor(Math.min((totalBytes * 0.6) / MB, freeBytes / MB - RESERVE_MB)))

/**
 * Der Befehl `file` mit `args` im Scope `unit` mit höchstens `mb` Speicher. Ohne Auslagern, sonst steht der Rechner, bevor
 * die Grenze greift. `systemd-run --scope` ersetzt sich durch den Befehl: Prozessnummer, Ordner und Umgebung bleiben.
 */
export const limited = (file, args, { unit, mb }) => ({
  file: 'systemd-run',
  args: [
    ...['--user', '--scope', '--quiet', `--unit=${unit}`],
    ...['--property', `MemoryMax=${mb}M`, '--property', 'MemorySwapMax=0', '--', file, ...args]
  ]
})

const systemctl = (...args) => spawnSync('systemctl', ['--user', ...args], { encoding: 'utf8' })

/**
 * Die Grenze für einen Befehl auf diesem Rechner, oder nichts: kein kleiner Linux-Rechner, kein systemd oder abgeschaltet.
 * `MINIMAP_SPEICHERGRENZE` geht vor: `aus` oder eine Zahl in MB.
 */
export function memoryLimit(env = process.env) {
  const wanted = env['MINIMAP_SPEICHERGRENZE']
  if (process.platform !== 'linux' || !isSmallMachine(env) || wanted === 'aus') return undefined
  const probe = spawnSync('systemd-run', ['--user', '--scope', '--quiet', 'true'], { stdio: 'ignore' })
  if (probe.status !== 0) return undefined
  return {
    unit: `minimap-pruefung-${process.pid}.scope`,
    mb: Number(wanted) > 0 ? Math.floor(Number(wanted)) : limitMb(totalmem(), freemem())
  }
}

/** Geht der Speicher des ganzen Rechners aus, trifft es zuerst diesen Prozess und seine Kinder, nicht die App. */
export function goFirst() {
  try {
    writeFileSync('/proc/self/oom_score_adj', '1000')
  } catch {
    // Ohne diesen Vorrang gilt immer noch die Grenze.
  }
}

const LOOK_MS = 1_000
/** So lange darf ein Befehl die Grenze fast ausfüllen. */
const FULL_MS = 15_000

/**
 * Ob ein Befehl an der Grenze feststeckt: `look(anon)` nimmt jede Sekunde seinen eigenen Speicher in Bytes. Bevor der
 * Kernel abbricht, wirft er immer wieder Dateiseiten hinaus und liest sie neu; `tsgolint` stand so über 200 s.
 */
export function stuckAt(mb) {
  let full = 0
  return (anonBytes) => {
    full = anonBytes >= mb * MB * 0.9 ? full + LOOK_MS : 0
    return full >= FULL_MS
  }
}

/** Die Datei, in der der Kernel den Speicher des Scopes `unit` aufschlüsselt. */
const memoryStat = (unit) =>
  `/sys/fs/cgroup${systemctl('show', unit, '--property=ControlGroup', '--value').stdout.trim()}/memory.stat`

/** Der eigene Speicher in Bytes aus dem Text von `memory.stat`, ohne Dateiseiten. */
const anonIn = (text) => Number(/^anon (\d+)$/m.exec(text)?.[1])

/** Beendet den Scope, sobald er feststeckt. Die Funktion, die zurückkommt, hört auf und sagt, ob es so kam. */
export function watch({ unit, mb }) {
  const stuck = stuckAt(mb)
  let ended = false
  let stat
  function look() {
    stat ??= memoryStat(unit)
    if (!stuck(anonIn(readFileSync(stat, 'utf8')))) return
    ended = true
    systemctl('kill', '--signal=SIGKILL', unit)
  }
  const timer = setInterval(() => {
    if (ended) return
    try {
      look()
    } catch {
      // Der Scope beginnt oder endet gerade.
      stat = undefined
    }
  }, LOOK_MS)
  return () => {
    clearInterval(timer)
    return ended
  }
}

/** Ob der Scope `unit` an seiner Grenze endete; räumt ihn dann weg. Ein Scope ohne Fehler ist schon fort. */
export function hitLimit(unit) {
  if (systemctl('show', unit, '--property=Result').stdout?.trim() !== 'Result=oom-kill') return false
  systemctl('reset-failed', unit)
  return true
}
