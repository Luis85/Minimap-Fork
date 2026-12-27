// Liest den Ordner der Akten eines Projekts für die Skripte und sagt, neben welcher Akte keine neue entstehen darf.
//
// Eine beschädigte Akte schreibt kein Skript (E290). Damit ihr Pull Request keine zweite bekommt (E295), liest
// `identityIn` aus einem Kopf mit Fehlern noch Branch, Nummer und ID, nach derselben Regel wie die App
// (src/shared/damaged-record.ts). Das gilt nur für diese Frage; die Werte einer Akte liest weiter allein `readRecord`.
import { isUtf8 } from 'node:buffer'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { recordIdentity, wholeHead } from '../../src/shared/damaged-record.ts'
import { isSafeRefName } from '../../src/shared/git/ref-name.ts'
import { readYamlHead } from '../../src/shared/yaml-head.ts'
import { isLossy, readRecord } from './pr-record.mjs'
import { Refused } from './record-file.mjs'

/** @typedef {import('./record-folder.d.mts').RecordFile} RecordFile */
/** @typedef {import('./record-folder.d.mts').LockedFile} LockedFile */
/** @typedef {import('./record-folder.d.mts').RecordFiles} RecordFiles */

const READERS = { read: readYamlHead, isBranch: isSafeRefName }
const LOSSY = 'Der Kopf lässt sich nicht ohne Verlust neu schreiben'

/**
 * Was der Text einer beschädigten Akte noch über sie verrät, wie in der App. `head`: ihr Kopf, wenn ihn das Skript schon
 * ohne Fehler las; er kann auch Verweise enthalten.
 * @param {string} text
 * @param {Record<string, unknown>} [head]
 */
export const identityIn = (text, head) =>
  recordIdentity(text, READERS, head ? { data: head } : wholeHead(text, READERS))

/** Branch und Nummer aus einem lesbaren Kopf; in Fassung 1 heißen und stehen sie anders. */
const branchOf = (/** @type {any} */ head) => (head?.schema_version === 1 ? head.head : head?.branch)
const numberOf = (/** @type {any} */ head) => (head?.schema_version === 1 ? head.number : head?.github?.number)

/** Steht in einem Text für das Zeichen selbst. */
const ESCAPED = /\\(?:U[0-9a-fA-F]{8}|[uU][0-9a-fA-F]{4}|[xX][0-9a-fA-F]{2}|["/_NLP]|\r?\n[ \t]*)/g
const spaces = new Map([
  ['\\_', '\u00a0'],
  ['\\N', '\u0085'],
  ['\\L', '\u2028'],
  ['\\P', '\u2029']
])
function character(/** @type {string} */ source) {
  if (source.includes('\n')) return ''
  if (source.length === 2) return spaces.get(source) ?? source.slice(1)
  const code = Number.parseInt(source.slice(2), 16)
  return code <= 0x10ffff ? String.fromCodePoint(code) : source
}

/**
 * Ob der Name eines Branchs irgendwo im Text steht, als ganzer: `zweig` trifft weder `zweig-2` noch `feature/zweig`, aber
 * `origin/zweig`. Im Zweifel ja.
 * @param {string} text
 * @param {string} branch
 */
export function mentionsBranch(text, branch) {
  const name = branch.normalize('NFC').replace(/[\\^$.*+?()[\]{}|/]/g, String.raw`\$&`)
  const char = String.raw`[\p{L}\p{M}\p{N}_-]`
  const start = String.raw`(?:(?<=(?:origin|heads|tree)/)|(?<!${char})(?<!${char}[.+@#%/]))`
  const whole = new RegExp(`${start}${name}(?!${char})(?![.+@#%/]${char})`, 'u')
  // Innerhalb doppelter Anführungszeichen sind zwei Apostrophe wörtlich gemeint.
  // Deshalb beide YAML-Schreibweisen unabhängig voneinander lesen.
  const values = [text, text.replace(ESCAPED, character), text.replaceAll("''", "'")]
  return values.some((one) => whole.test(one.normalize('NFC')))
}

/** @param {string} file */
function bytesOf(file) {
  try {
    return { bytes: readFileSync(file) }
  } catch (error) {
    const { code } = /** @type {NodeJS.ErrnoException} */ (error)
    return { reason: `Die Datei lässt sich nicht lesen (${code})` }
  }
}

/**
 * Liest eine Datei des Ordners. Lässt sie sich nicht öffnen oder ist sie kein UTF-8, nennt `parsed` den Grund.
 * @param {string} file
 * @returns {RecordFile}
 */
export function readRecordFile(file) {
  const { bytes, reason } = bytesOf(file)
  if (!bytes) return { file, text: '', parsed: { reason: reason ?? '' } }
  const text = bytes.toString('utf8')
  return { file, bytes, text, parsed: isUtf8(bytes) ? readRecord(text) : { reason: 'Die Datei ist kein UTF-8' } }
}

/**
 * Ob die Datei eine Akte sein kann: nach ihrem Namen, ihrer Fassung oder ihrer ID. Eine README ist keine, auch nicht,
 * wenn sie unter einer Überschrift eine Fassung nennt.
 */
function maybeRecord(/** @type {string} */ file, /** @type {string} */ text, /** @type {any} */ { head, error }) {
  if (/^(pr|\d+)-/.test(basename(file))) return true
  if (head) return 'schema_version' in head || head.id === basename(file, '.md')
  return Boolean(error) || /^schema_version:/m.test(text.split(/^(?:#|```)/m, 1)[0] ?? '')
}

/** @param {RecordFile} one @returns {LockedFile} */
function lockedFile({ parsed, ...one }) {
  const { reason = '', head, error } = /** @type {import('./pr-record.d.mts').LockedRecord} */ (parsed)
  const version = head?.['schema_version']
  // Auch eine neuere Fassung kann einen beschädigten Kopf haben. Nur eine heile bleibt Minimap vorbehalten.
  const newer = Number.isInteger(version) && Number(version) > 3
  const lossy = newer && isLossy(one.text)
  const possible = maybeRecord(one.file, one.text, { head, error })
  return {
    ...one,
    reason: lossy ? LOSSY : reason,
    head,
    error,
    possible,
    damaged: possible && (!newer || lossy),
    ...identityIn(one.text, head)
  }
}

/**
 * Liest eine Akte für eine Liste, die nichts schreibt. Eine beschädigte und eine Datei, die sich nicht öffnen lässt, nennt
 * es auf stderr, statt die übrigen aufzuhalten; auch für eine heile neuerer Fassung oder eine README kommt nichts zurück.
 * @param {string} file
 */
export function readListed(file) {
  const one = readRecordFile(file)
  if ('meta' in one.parsed) return one.parsed
  const { damaged, reason } = lockedFile(one)
  if (damaged || !one.bytes) console.error(`${file}: ${reason}, übersprungen`)
  return undefined
}

/**
 * Die Akten im Ordner: `records` kann ein Skript lesen und schreiben, `locked` nicht.
 * @param {string} folder
 * @returns {RecordFiles}
 */
export function readRecordFolder(folder) {
  const names = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.md')) : []
  /** @type {RecordFiles} */
  const files = { records: [], locked: [] }
  for (const one of names.map((name) => readRecordFile(join(folder, name))))
    if ('meta' in one.parsed) files.records.push({ ...one, parsed: one.parsed, meta: one.parsed.meta })
    else files.locked.push(lockedFile(one))
  return files
}

/** Alle beschädigten Akten, auch die lesbaren, die kein Skript ohne Verlust schreiben könnte. @param {RecordFiles} files */
function damagedIn({ records, locked }) {
  const lossy = records.filter(({ text }) => isLossy(text))
  return [
    ...locked.filter(({ damaged }) => damaged),
    ...lossy.map(({ meta, ...one }) => ({ ...one, reason: LOSSY, ...identityIn(one.text, { ...meta }) }))
  ]
}

/** @param {{ file: string, reason: string }} one @param {string} [why] @returns {never} */
function refuse({ file, reason }, why) {
  throw new Refused(`${file}: ${reason}${why ? `; ${why}` : ''}`)
}

/**
 * Scheitert vor dem Anlegen, wenn für den Branch schon eine beschädigte Akte da ist oder eine ungekoppelte in einer
 * Fassung, die das Skript nicht kennt.
 * @param {RecordFiles} files
 * @param {string | undefined} branch
 */
function refuseSecond(files, branch) {
  if (!branch) return
  const second = `für den Branch ${branch} entsteht keine zweite Akte`
  const damaged = damagedIn(files).find((one) => one.branch === branch || one.doubtful.includes(branch))
  if (damaged) refuse(damaged, `${second}, die beschädigte erst reparieren`)
  const other = files.locked.find((one) => !one.damaged && !numberOf(one.head) && branchOf(one.head) === branch)
  if (other) refuse(other, second)
}

const UNREAD = 'ihr Branch ist nicht lesbar'

/**
 * Wie `refuseSecond`, für eine neue Akte aus dem Abgleich mit GitHub: Er legt keine an, solange von einer beschädigten
 * der Branch nicht lesbar ist (E296). Dasselbe gilt neben einer neueren Fassung, die weder Branch noch Nummer nennt; in
 * Fassung 4 heißt kein Branch: Sie hat keinen.
 * @param {RecordFiles} files
 * @param {string | undefined} branch
 */
export function refuseSynced(files, branch) {
  refuseSecond(files, branch)
  const damaged = damagedIn(files).find((one) => one.branch === undefined)
  if (damaged)
    refuse(damaged, `${UNREAD}. Der Abgleich legt keine neue Akte an, auch nicht für ${branch}: erst reparieren`)
  const silent = files.locked.find(({ possible, damaged: broken, head, numbers }) => {
    const known = broken || head?.['schema_version'] === 4 || branchOf(head) !== undefined
    return possible && !known && !numbers.length
  })
  if (silent) refuse(silent, `sie könnte die Akte für den Branch ${branch} sein, erst reparieren`)
}

/** @typedef {{ id?: string, marker?: string | null, number?: number }} Key */
/** @typedef {{ meta: import('./pr-record.d.mts').PrMeta } | null} Found */

/** Ob der Aufruf diese Akte meint, auch wenn es `found` gibt. @param {LockedFile} one @param {Key} key @param {Found} found */
function isMeant(one, { id, marker, number }, found) {
  const own = [basename(one.file, '.md'), ...one.ids]
  const names = (/** @type {(string | null | undefined)[]} */ list) => list.some((name) => name && own.includes(name))
  if (!one.damaged || !found) return names([id, marker]) || one.numbers.some((known) => known === number)
  const { github, id: healthy } = found.meta
  return names([id, github?.number === number ? null : marker].filter((name) => name !== healthy))
}

/**
 * Scheitert, wenn --id, die Markierung oder die GitHub-Nummer eine Akte nennt, die das Skript nicht schreibt. `found` ist
 * die Akte, die es stattdessen nähme: Eine beschädigte hält sie nur auf, wenn --id oder die Markierung die beschädigte
 * meint, und ist `found` schon mit dem Pull Request gekoppelt, nur --id.
 * @param {LockedFile[]} locked
 * @param {Key} key
 * @param {Found} found
 */
export function refuseNamed(locked, key, found) {
  const meant = locked.find((one) => isMeant(one, key, found))
  if (meant) refuse(meant, meant.damaged ? 'der Aufruf meint diese Akte, erst reparieren' : undefined)
}

/** Ob der Branch irgendwo in der Datei steht, auch wenn sie kein UTF-8 ist. */
const mentions = (/** @type {{ text: string, bytes?: Buffer }} */ { text, bytes }, /** @type {string} */ branch) =>
  mentionsBranch(text, branch) ||
  (bytes !== undefined && !isUtf8(bytes) && mentionsBranch(bytes.toString('latin1').replaceAll('\0', ''), branch))

/**
 * Wie `refuseSecond`, für eine Akte auf ausdrücklichen Wunsch (`--new`): Ist der Branch einer beschädigten nicht lesbar,
 * scheitert es nur, wenn sie den gewünschten nennt, ein abgebrochener Name sein Anfang ist oder ihre Nummer in einer
 * anderen Akte zu ihm gehört. Sonst nennt das Ergebnis sie, je Akte eine Zeile.
 * @param {RecordFiles} files
 * @param {string} branch
 */
export function refuseNew(files, branch) {
  refuseSecond(files, branch)
  const linked = [
    ...files.records.map(({ file, meta }) => ({ file, branch: branchOf(meta), numbers: [numberOf(meta)] })),
    ...files.locked
  ]
  return damagedIn(files).flatMap((one) => {
    if (one.branch !== undefined) return []
    if (mentions(one, branch))
      refuse(one, `${UNREAD}, und ${branch} steht darin: Es kann seine Akte sein, erst reparieren`)
    const cut = one.cut.find((start) => branch.normalize('NFC').startsWith(start.normalize('NFC')))
    if (cut !== undefined)
      refuse(
        one,
        `${UNREAD}, und ${branch} beginnt wie der Rest „${cut}“ darin: Es kann seine Akte sein, erst reparieren`
      )
    const number = one.numbers.find((known) =>
      linked.some((other) => other.file !== one.file && other.branch === branch && other.numbers.includes(known))
    )
    if (number !== undefined)
      refuse(one, `${UNREAD}, aber #${number} gehört zum Branch ${branch}: Es kann seine Akte sein, erst reparieren`)
    return [
      `${one.file}: ${one.reason}; ${UNREAD}, ${branch} steht nicht darin. Die neue Akte entsteht, diese reparieren`
    ]
  })
}
