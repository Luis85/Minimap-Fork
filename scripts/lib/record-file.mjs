// Schreibt Akten eines Pull Requests (native-pull-requests/30), für jedes Skript, das eine ändert: erst ganz in eine
// Datei daneben, dann an ihren Platz, unter einer Sperre für den Ordner und nur über den Stand, der gelesen wurde.
//
// Die Sperre ist je Prozess eine eigene, leere Datei mit eindeutigem Namen, die ihn und seine Zeit nennt. Wer seine
// angelegt hat und danach keine andere lebende im Ordner sieht, hält sie; von zweien, die sich sehen, wartet der ältere,
// und der jüngere zieht zurück. Eine verwaiste zählt nicht mehr und darf jeder löschen: Sie kommt unter ihrem Namen nie
// wieder, darum trifft das Aufräumen nie die Sperre eines anderen.
//
// Hilfsdateien sind versteckt und enden auf `.log`: Akten enden auf `.md`, und Git übergeht `*.log` schon. Ist eine Akte
// ein Verweis, liegt ihre neben dem Ziel, denn über die Grenze eines Dateisystems lässt sich nichts umbenennen. Dort nennt
// ihr Name den Ordner der Akten: Für den Ordner des Ziels gilt eine andere Sperre, und keiner räumt die des anderen weg.
import { createHash, randomUUID } from 'node:crypto'
import { accessSync, chmodSync, constants, lstatSync, readFileSync, readdirSync, readlinkSync } from 'node:fs'
import { existsSync, mkdirSync, realpathSync, renameSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs'
import { hostname } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { processAlive } from './file-lock.mjs'

/** Ein Aufruf, den ein Skript ablehnt; die Meldung ist für den Aufrufer. */
export class Refused extends Error {}

/** So lange wartet ein Aufruf auf andere, bevor er scheitert. */
const WAIT_MS = 30_000
/**
 * Ab diesem Alter gilt eine Sperre als verwaist, auch wenn ihr Prozess zu leben scheint: Die Nummer kann neu vergeben
 * sein. Es zählt ab dem Beginn des Wartens und ist darum viel länger als `WAIT_MS`.
 */
const STALE_MS = 120_000
/** So lange wiederholt ein Aufruf, was eine offene Datei unter Windows gerade verhindert. */
const BUSY_MS = 1000
const BUSY = new Set(['EPERM', 'EACCES', 'EBUSY'])

const CLAIM = /^\.sperre-(\d+)-(\d+)-([0-9a-f]{8})-[0-9a-f-]{36}\.log$/
const DRAFT = /^\.akte-[0-9a-f-]{36}\.log$/

const sleep = (/** @type {number} */ ms) => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
const shortHash = (/** @type {string} */ text) => createHash('sha1').update(text).digest('hex').slice(0, 8)
const codeOf = (/** @type {unknown} */ error) => /** @type {NodeJS.ErrnoException} */ (error).code

/**
 * Wo eine Prozessnummer gilt: Rechner und, unter Linux, der Namensraum. In einem Container oder einer Sandbox heißt „kein
 * solcher Prozess“ nichts über die anderen; dort zählt nur das Alter.
 */
function placeOfPids() {
  let space = ''
  try {
    space = readlinkSync('/proc/self/ns/pid')
  } catch {
    // Kein Linux.
  }
  return shortHash(`${hostname()} ${space}`)
}

/**
 * Wiederholt einen Schritt, solange ein anderes Programm die Datei hält.
 * @template T
 * @param {() => T} step
 * @returns {T}
 */
function patiently(step) {
  const end = Date.now() + BUSY_MS
  for (;;) {
    try {
      return step()
    } catch (error) {
      if (!BUSY.has(codeOf(error) ?? '') || Date.now() > end) throw error
      sleep(25)
    }
  }
}

/** Löscht eine Hilfsdatei. Misslingt es, räumt sie der nächste Aufruf weg. @param {string} path */
function discard(path) {
  try {
    patiently(() => rmSync(path, { force: true }))
  } catch {
    // Was schon geschrieben ist, gilt; eine liegende Hilfsdatei stört niemanden.
  }
}

/** Der Ordner, in dem eine Akte wirklich liegt; ohne sie `folder`. @param {string} file @param {string} folder */
function homeOf(file, folder) {
  try {
    return dirname(realpathSync(file))
  } catch {
    return folder
  }
}

/** Beginnt den Namen jeder Hilfsdatei, die für Akten aus `folder` in einem anderen Ordner liegt. @param {string} folder */
const farPrefix = (folder) => `.akte-${shortHash(realpathSync(folder))}-`

/** Wo die Hilfsdatei zu einer Akte liegt: im selben Ordner wie die Datei, die sie ersetzt. @param {string} folder @param {string} file */
function draftFor(folder, file) {
  const home = realpathSync(folder)
  const target = homeOf(file, home)
  return target === home
    ? join(folder, `.akte-${randomUUID()}.log`)
    : join(target, `${farPrefix(folder)}${randomUUID()}.log`)
}

/** Löscht, was ein abgebrochener Aufruf zurückließ, auch neben den Zielen von Verweisen. @param {string} folder */
function discardDrafts(folder) {
  const entries = readdirSync(folder, { withFileTypes: true })
  for (const { name } of entries) if (DRAFT.test(name)) discard(join(folder, name))
  const links = entries.filter((entry) => entry.isSymbolicLink() && entry.name.endsWith('.md'))
  const prefix = farPrefix(folder)
  for (const target of new Set(links.map(({ name }) => homeOf(join(folder, name), folder))))
    for (const name of namesIn(target)) if (name.startsWith(prefix)) discard(join(target, name))
}

/** @param {string} folder */
function namesIn(folder) {
  try {
    return readdirSync(folder)
  } catch {
    // Wer den Ordner nicht lesen darf, hat dort auch nichts angelegt.
    return []
  }
}

/** Ob die Sperre keinem laufenden Aufruf mehr gehört. @param {RegExpExecArray} claim @param {string} place */
function isOrphaned([, at, pid, where], place) {
  // Auch eine Zeit weit in der Zukunft: Die Uhr ging falsch.
  if (Math.abs(Date.now() - Number(at)) > STALE_MS) return true
  // Die eigene Nummer in einer fremden Sperre ist neu vergeben: Ein Prozess hält nur eine.
  return where === place && (Number(pid) === process.pid || !processAlive(Number(pid)))
}

/**
 * Die Namen der lebenden Sperren im Ordner; verwaiste löscht es dabei.
 * @param {string} folder
 * @param {string} own
 * @param {string} place
 */
function liveClaims(folder, own, place) {
  return readdirSync(folder).filter((name) => {
    const claim = CLAIM.exec(name)
    if (!claim || name === own || !isOrphaned(claim, place)) return Boolean(claim)
    discard(join(folder, name))
    return false
  })
}

/** Legt den Ordner an und merkt sich in `made`, was dafür fehlte. @param {string} folder @param {Set<string>} made */
function makeFolder(folder, made) {
  const missing = []
  for (let path = resolve(folder); !existsSync(path); path = dirname(path)) missing.push(path)
  if (!missing.length) return
  for (const path of missing) made.add(path)
  mkdirSync(folder, { recursive: true })
}

/** Nimmt angelegte Ordner wieder weg; in welchem etwas liegt, der bleibt. @param {Set<string>} made */
function removeFolders(made) {
  // Von innen nach außen, auch wenn einer erst im zweiten Anlauf dazukam.
  for (const path of [...made].sort((one, other) => other.length - one.length)) {
    try {
      rmdirSync(path)
    } catch {
      // Ein anderer Aufruf braucht ihn schon.
    }
  }
}

/** Legt die eigene Sperre an, mit `made` auch den Ordner. @param {string} folder @param {string} own @param {Set<string> | undefined} made */
function claimFolder(folder, own, made) {
  if (isThere(join(folder, own))) return
  for (let left = 100; ; left--) {
    try {
      if (made) makeFolder(folder, made)
      writeFileSync(join(folder, own), '', { flag: 'wx' })
      return
    } catch (error) {
      // Ein gescheiterter Aufruf hat den Ordner, den er angelegt hatte, dazwischen weggenommen.
      if (!made || codeOf(error) !== 'ENOENT' || !left) throw error
    }
  }
}

/**
 * Wartet, bis die Sperre `own` die einzige lebende ist.
 * @param {string} folder
 * @param {string} own
 * @param {string} place
 * @param {Set<string> | undefined} made
 */
function acquire(folder, own, place, made) {
  const end = Date.now() + WAIT_MS
  for (;;) {
    claimFolder(folder, own, made)
    const claims = liveClaims(folder, own, place)
    const others = claims.filter((name) => name !== own)
    // Fehlt die eigene, hat sie jemand für verwaist gehalten: von vorn.
    if (!others.length && claims.length) return
    if (Date.now() > end)
      throw new Refused(`${folder}: Ein anderer Aufruf hält die Akten, nach ${WAIT_MS / 1000} s abgebrochen`)
    if (others.some((name) => name < own)) discard(join(folder, own))
    sleep(20)
  }
}

const isThere = (/** @type {string} */ file) => Boolean(lstatSync(file, { throwIfNoEntry: false }))

/**
 * Scheitert, wenn die Datei nicht mehr der gelesene Stand ist; `before` fehlt, wenn es sie nicht geben darf.
 * @param {string} file
 * @param {Buffer | undefined} before
 */
function refuseChanged(file, before) {
  if (!before) {
    if (isThere(file)) throw new Refused(`${file}: Inzwischen entstanden, sie bleibt unverändert`)
    return
  }
  if (!isThere(file)) throw new Refused(`${file}: Inzwischen gelöscht, sie entsteht nicht neu`)
  if (!readFileSync(file).equals(before)) throw new Refused(`${file}: Inzwischen geändert, sie bleibt unverändert`)
}

/**
 * Bringt eine Akte unter ihren neuen Namen und ersetzt sie dort. Scheitert das Zweite, kommt der alte zurück; bricht der
 * Prozess dazwischen ab, liegt der alte Stand unter dem neuen Namen, und der nächste Aufruf macht dort weiter.
 * @param {string} draft
 * @param {string} from
 * @param {string} file
 * @param {Buffer} before
 */
function moveOver(draft, from, file, before) {
  refuseChanged(file, undefined)
  renameSync(from, file)
  try {
    if (!readFileSync(file).equals(before)) throw new Refused(`${from}: Inzwischen geändert, sie bleibt unverändert`)
    renameSync(draft, realpathSync(file))
  } catch (error) {
    if (!isThere(from)) patiently(() => renameSync(file, from))
    throw error
  }
}

/**
 * Ersetzt eine Akte, unter der Sperre `claim`. Zwischen dem letzten Vergleich und dem Umbenennen bleibt ein Augenblick,
 * in dem ein Programm ohne diese Sperre (Minimap, ein Editor) schreiben kann; kein Dateisystem vergleicht und ersetzt in
 * einem. Für zwei Skripte bleibt er nicht: Wer eine Sperre für verwaist hält, löscht danach auch die Hilfsdatei ihres
 * Halters, ehe er liest, und dessen Umbenennen scheitert.
 * @param {string} claim
 * @param {string} draft
 * @param {{ file: string, text: string, before?: Buffer, from?: string }} change
 */
function replace(claim, draft, { file, text, before, from = file }) {
  writeFileSync(draft, text, { flag: 'wx', flush: true })
  patiently(() => {
    if (!isThere(claim))
      throw new Refused(`${from}: Ein anderer Aufruf hat die Sperre übernommen, sie bleibt unverändert`)
    refuseChanged(from, before)
    if (before) {
      // Eine schreibgeschützte Akte bleibt geschützt; `rename` fragte danach nicht.
      accessSync(from, constants.W_OK)
      chmodSync(draft, statSync(from).mode)
    }
    if (before && from !== file) moveOver(draft, from, file, before)
    else renameSync(draft, before ? realpathSync(file) : file)
  })
}

/**
 * Fährt `step`, während kein anderes Skript Akten in `folder` schreibt. Der Ordner ist vorhanden; mit `creates` entsteht
 * er, und scheitert der Aufruf, verschwindet er wieder. `step` läuft synchron
 * und bekommt die eine Funktion, die schreibt: `file` erhält `text`, wenn die Akte noch die gelesenen Bytes `before` hat
 * (ohne `before`: wenn es sie noch nicht gibt); `from` ist ihr bisheriger Name. Sie wirft `Refused` mit Datei und Grund,
 * und dann ist alles, wie es war. Nicht verschachteln: Je Prozess gibt es eine Sperre.
 * @template T
 * @param {string} folder
 * @param {(write: (change: { file: string, text: string, before?: Buffer, from?: string }) => void) => T} step
 * @param {{ creates?: boolean }} [options]
 * @returns {T}
 */
export function withRecordLock(folder, step, { creates = false } = {}) {
  const place = placeOfPids()
  const own = `.sperre-${Date.now()}-${process.pid}-${place}-${randomUUID()}.log`
  /** @type {Set<string>} */
  const made = new Set()
  let done = false
  try {
    reported(folder, () => {
      acquire(folder, own, place, creates ? made : undefined)
      discardDrafts(folder)
    })
    const result = step((change) => {
      let draft = ''
      try {
        reported(change.from ?? change.file, () => {
          draft = draftFor(folder, change.from ?? change.file)
          replace(join(folder, own), draft, change)
        })
      } finally {
        if (draft) discard(draft)
      }
    })
    done = true
    return result
  } finally {
    discard(join(folder, own))
    if (!done) removeFolders(made)
  }
}

/** Macht aus einem Fehler des Dateisystems eine Ablehnung, die Datei und Grund nennt. @param {string} path @param {() => void} step */
function reported(path, step) {
  try {
    step()
  } catch (error) {
    if (error instanceof Refused) throw error
    throw new Refused(`${path}: Nicht geschrieben (${codeOf(error) ?? String(error)})`)
  }
}
