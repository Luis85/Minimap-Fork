// Die Sperre „eine große Prüfung zur Zeit“ für einen kleinen Linux-Rechner (infrastructure/46): dieselbe Datei, die Sessions
// auch von Hand nehmen (`flock ~/.cache/minimap-schwerer-lauf.lock npm run …`). Es soll keine zweite daneben geben, sonst
// wissen die beiden Wege nichts voneinander.
//
// Node kennt kein `flock`. Ein kleiner Helfer (`flock … cat`) hält die Sperre und hängt an einer Leitung dieses Prozesses:
// Endet der, auch hart, schließt sich die Leitung, der Helfer geht, und die Sperre ist frei. Aufräumen muss niemand.
//
// Wer sie hält, sagt der Kernel in /proc. Daran erkennt ein Befehl auch, dass ein Vorfahr sie schon hat, und wartet nicht
// auf sich selbst; `flock` von Hand setzt dafür keine Variable.
import { spawn } from 'node:child_process'
import { closeSync, mkdirSync, openSync, readFileSync, readdirSync, readlinkSync, statSync } from 'node:fs'
import { Socket } from 'node:net'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

/** Neben einem eigenen Ordner der Warteschlange (Tests) liegt auch eine eigene Sperre. */
export const lockFile = (env) =>
  env['MINIMAP_WARTESCHLANGE_ORDNER']
    ? join(env['MINIMAP_WARTESCHLANGE_ORDNER'], 'schwerer-lauf.lock')
    : join(homedir(), '.cache', 'minimap-schwerer-lauf.lock')

/** Der Wert von `read`, oder `fallback`, wenn der Prozess gerade endete oder jemand anderem gehört. */
function orElse(fallback, read) {
  try {
    return read()
  } catch {
    return fallback
  }
}

/**
 * Die Prozessnummern, die die Datei mit der Nummer `inode` gesperrt halten, aus dem Text von `/proc/locks` oder
 * `/proc/<pid>/fdinfo/<n>`. Wer noch wartet, steht dort mit einem Pfeil und zählt nicht.
 */
export const lockOwners = (text, inode) =>
  [...text.matchAll(/^(?:lock:\s*)?\d+: FLOCK\s+\S+\s+\S+\s+(\d+) [\da-f]+:[\da-f]+:(\d+) /gm)]
    .filter(([, , file]) => file === String(inode))
    .map(([, pid]) => Number(pid))

const ownersOf = (inode) => orElse([], () => lockOwners(readFileSync('/proc/locks', 'utf8'), inode))

/** Hat der Prozess die gesperrte Datei offen? Ein Kind erbt sie, auch wenn `flock` selbst schon fort ist. */
const holds = (pid, inode) =>
  orElse([], () => readdirSync(`/proc/${pid}/fdinfo`)).some(
    (fd) =>
      lockOwners(
        orElse('', () => readFileSync(`/proc/${pid}/fdinfo/${fd}`, 'utf8')),
        inode
      ).length > 0
  )

/** Der Name des Programms steht in Klammern und darf selbst welche enthalten. */
const parentOf = (pid) =>
  orElse(0, () =>
    Number(
      readFileSync(`/proc/${pid}/stat`, 'utf8')
        .replace(/^.*\) \S /s, '')
        .split(' ')[0]
    )
  )

/** Hält dieser Prozess oder einer seiner Vorfahren die Sperre schon? */
function heldAbove(inode) {
  if (ownersOf(inode).length === 0) return false
  for (let pid = process.pid; pid > 1; pid = parentOf(pid)) if (holds(pid, inode)) return true
  return false
}

/** Der Helfer meldet sich, sobald er die Sperre hat. Sein letztes Argument nennt den Inhaber für die Wartenden. */
const HELPER = 'echo frei; exec cat'

/** Wer die Sperre hält, für die Ausgabe: der Befehl eines Helfers, sonst die Befehlszeile. */
function describe(pid) {
  const args = orElse('', () => readFileSync(`/proc/${pid}/cmdline`, 'utf8'))
    .split('\0')
    .filter(Boolean)
  if (args.includes(HELPER)) return args.at(-1)
  if (args.length === 0) return `ein Kind des beendeten Prozesses ${pid}`
  const cwd = orElse('?', () => readlinkSync(`/proc/${pid}/cwd`))
  return `${args.join(' ').slice(0, 120)} in ${cwd} (Prozess ${pid})`
}

/** Startet den Helfer; `taken` wird `true`, sobald er die Sperre hat, und `false`, wenn es `flock` nicht gibt. */
function startHelper(file, label) {
  // Eigene Gruppe: Strg+C beendet den Befehl, der die Sperre braucht, nicht vorher den Helfer.
  const helper = spawn('flock', ['-x', file, 'sh', '-c', HELPER, 'sh', label], {
    detached: true,
    stdio: ['pipe', 'pipe', 'ignore']
  })
  helper.stdin.on('error', () => {})
  const taken = new Promise((resolve) => {
    helper.stdout.once('data', () => resolve(true))
    helper.once('error', () => resolve(false))
    helper.once('close', () => resolve(false))
  })
  return { helper, taken }
}

/** Die Datei anlegen, falls es sie noch nicht gibt, und ihre Nummer im Dateisystem. */
function inodeOf(file) {
  mkdirSync(dirname(file), { recursive: true })
  closeSync(openSync(file, 'a'))
  return statSync(file).ino
}

/** Wartet, bis der Helfer die Sperre hat, und nennt sofort und nach jedem Wechsel, wer sie sonst hält (`others`). */
async function waitUntilTaken(taken, others, tell, pollMs) {
  let told = ''
  let state = await Promise.race([taken, sleep(Math.min(300, pollMs))])
  while (state === undefined) {
    const owners = others() || told
    if (owners !== told) tell(owners)
    told = owners
    state = await Promise.race([taken, sleep(pollMs)])
  }
}

/** Weder der Helfer noch seine Leitungen halten diesen Prozess am Ende offen. */
function letGo(helper) {
  helper.unref()
  for (const pipe of [helper.stdin, helper.stdout]) if (pipe instanceof Socket) pipe.unref()
}

/**
 * Wartet auf die Sperre `file` und hält sie bis zum Ende dieses Prozesses oder bis zum Aufruf der zurückgegebenen Funktion.
 * `label` nennt diesen Befehl, `tell` bekommt sofort und nach jedem Wechsel den Inhaber. Hält ein Vorfahr sie, geht es
 * gleich weiter, ebenso ohne `flock` und ohne Schreibrecht an der Datei: lieber laufen als die Prüfung scheitern lassen.
 */
export async function takeLock(file, label, tell, pollMs = 1_000) {
  const inode = orElse(undefined, () => inodeOf(file))
  if (inode === undefined || heldAbove(inode)) return () => {}
  const { helper, taken } = startHelper(file, label)
  // Der eigene Helfer hat sie manchmal schon, bevor seine Meldung ankommt.
  const isOther = (owner) => owner !== label
  await waitUntilTaken(taken, () => ownersOf(inode).map(describe).filter(isOther).join('; '), tell, pollMs)
  letGo(helper)
  return () => helper.stdin.end()
}
