// Speichergrenze für schwere Befehle auf einem kleinen Linux-Rechner (remote-control/329). Ein Agent startet sie in der
// laufenden App; ohne Grenze nahm `tsgolint` (typbasiertes oxlint) dem Rechner allen Speicher, und die App endete mit. In
// einem eigenen Scope von systemd trifft es nur den Befehl selbst. Die Sessions der Nutzer bleiben, wie sie sind.
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { totalmem } from 'node:os'
import { isSmallMachine } from './machine-queue.mjs'

const MB = 1024 ** 2

/** Der Rest bleibt der App, dem Schreibtisch und den Agenten. */
export const limitMb = (totalBytes) => Math.floor((totalBytes * 0.6) / MB)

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

/**
 * Was Programme in Go (tsgolint) von der Grenze wissen müssen: Sie räumen ab drei Vierteln davon gründlicher auf, statt
 * hineinzulaufen, und zwei Kerne halten weniger zugleich im Speicher. Was gesetzt ist, geht vor.
 */
export const goEnv = (mb, env) => ({ GOMEMLIMIT: `${Math.floor(mb * 0.75)}MiB`, GOMAXPROCS: '2', ...env })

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
    mb: Number(wanted) > 0 ? Math.floor(Number(wanted)) : limitMb(totalmem())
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

/** Ob der Scope `unit` an seiner Grenze endete; räumt ihn dann weg. Ein Scope ohne Fehler ist schon fort. */
export function hitLimit(unit) {
  if (systemctl('show', unit, '--property=Result').stdout?.trim() !== 'Result=oom-kill') return false
  systemctl('reset-failed', unit)
  return true
}
