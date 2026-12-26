// Liest den Ordner der Akten eines Projekts für die Skripte und sagt, neben welcher Akte keine neue entstehen darf.
//
// Eine beschädigte Akte schreibt kein Skript (E290). Damit ihr Pull Request keine zweite bekommt (E295), liest
// `identityIn` aus einem Kopf mit Fehlern noch Branch, Nummer und ID, Feld für Feld aus dem Text. Das gilt nur für diese
// Frage; die Werte einer Akte liest weiter allein `readRecord`. Im Zweifel ist ein Branch nicht lesbar.
import { isUtf8 } from 'node:buffer'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { isSafeRefName } from '../../src/shared/git/ref-name.ts'
import { readYamlHead } from '../../src/shared/yaml-head.ts'
import { isLossy, readRecord } from './pr-record.mjs'
import { Refused } from './record-file.mjs'

/** @typedef {import('./record-folder.d.mts').Identity} Identity */
/** @typedef {import('./record-folder.d.mts').RecordFile} RecordFile */
/** @typedef {import('./record-folder.d.mts').LockedFile} LockedFile */
/** @typedef {import('./record-folder.d.mts').RecordFiles} RecordFiles */

/** Länger ist kein Feld, das einen Branch, eine Fassung oder eine ID nennt, und mehr verschiedene nennt kein Konflikt. */
const MAX_FIELD = 2000
const MAX_VALUES = 20

const MARK = /^(?:<{7}|={7}|>{7}|\|{7})(?: |$)/
const count = (/** @type {string[]} */ lines, /** @type {string} */ start) =>
  lines.filter((line) => line.startsWith(start)).length
/** Ob jeder Konflikt, der in den Zeilen beginnt, dort auch endet. @param {string[]} lines */
const isWhole = (lines) => count(lines, '<<<<<<<') === count(lines, '>>>>>>>')

/**
 * Die Zeilen des Kopfs ohne Konfliktmarken. Ohne Anfang oder Ende, oder wenn ein Konflikt über das Ende reicht: alles
 * bis zur ersten Überschrift.
 * @param {string} text
 */
function headLines(text) {
  const lines = text
    .replace(/^\uFEFF/, '')
    .replaceAll('\r\n', '\n')
    .split('\n')
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1
  const title = lines.findIndex((line) => /^(?:#|```)/.test(line))
  const upToTitle = title < 0 ? lines : lines.slice(0, title)
  const head = end > 0 && isWhole(lines.slice(0, end)) ? lines.slice(1, end) : upToTitle
  return isWhole(head) ? head.filter((line) => !MARK.test(line)) : []
}

/** Jede verschiedene Stelle, an der ein Feld ganz links steht, mit seinen eingerückten Zeilen. @param {string[]} lines @param {string} key */
function placesOf(lines, key) {
  const start = new RegExp(`^(?:"${key}"|'${key}'|${key})[ \\t]*:(?=\\s|$)`)
  /** @type {Set<string>} */
  const places = new Set()
  for (const [at, line] of lines.entries()) {
    if (!start.test(line)) continue
    let end = at + 1
    while (end < lines.length && /^(?:\s|$)/.test(lines[end] ?? '')) end++
    places.add(lines.slice(at, end).join('\n'))
  }
  return [...places]
}

/** Der Wert eines Felds allein gelesen; `undefined`, wenn das nicht ohne Fehler geht. @param {string} place @param {string} key */
function valueIn(place, key) {
  const data = /** @type {any} */ (readYamlHead(place, { ignore: 'warnings', maxLength: MAX_FIELD })?.data)
  const value = data?.[key]
  // Der Rest einer Klammer, die eine Zeile davor begann, gehört nicht zum Wert.
  const cut = typeof value === 'string' && /[,}\]]$/.test(value) && !/:\s*["']/.test(place)
  return cut ? undefined : value
}

/** Die verschiedenen Werte eines Felds ganz links. @param {string[]} lines @param {string} key @returns {unknown[]} */
function valuesOf(lines, key) {
  const places = placesOf(lines, key)
  if (places.length > MAX_VALUES) return [undefined]
  return [...new Set(places.map((place) => valueIn(place, key)))]
}

/** Die Nummern im Block `github`; stehen darin mehrere, alle. @param {string[]} lines */
function linkedNumbers(lines) {
  return placesOf(lines, 'github').flatMap((place) => {
    const block = valueIn(place, 'github')
    if (block !== undefined) return [block?.number]
    const found = [...place.matchAll(/(^|[\s{,])["']?number["']?[ \t]*:[ \t]*["']?(\d{1,15})(?=["'\s,}]|$)/g)]
    return found.map((match) => Number(match[2]))
  })
}

/** Ein Name, den ein Branch haben kann. @param {unknown} value */
const branchName = (value) =>
  typeof value === 'string' && isSafeRefName(value) && !value.includes('\uFFFD') ? value : undefined
const only = (/** @type {unknown[]} */ values) => (values.length === 1 ? values[0] : undefined)

/** @param {unknown[]} branches @param {unknown[]} numbers @param {unknown[]} ids @returns {Identity} */
const identity = (branches, numbers, ids) => ({
  branch: branchName(only(branches)),
  numbers: /** @type {number[]} */ (numbers.filter(Number.isInteger)),
  ids: /** @type {string[]} */ (ids.filter((id) => typeof id === 'string' && id !== ''))
})

/**
 * Was der Text einer beschädigten Akte noch über sie verrät. `branch` fehlt, wenn er nicht eindeutig dasteht: gar nicht,
 * nicht als Text oder mit zwei Werten, etwa in Konfliktmarken. `numbers` und `ids` nennen dann jeden Wert.
 * @param {string} text
 * @returns {Identity}
 */
export function identityIn(text) {
  const lines = headLines(text)
  const versions = valuesOf(lines, 'schema_version')
  const first = versions.includes(1)
  const fields = [...(first ? ['head'] : []), ...(first && versions.length === 1 ? [] : ['branch'])]
  const branches = new Set(fields.flatMap((key) => valuesOf(lines, key)))
  return identity(
    [...branches],
    [...(first ? valuesOf(lines, 'number') : []), ...linkedNumbers(lines)],
    valuesOf(lines, 'id')
  )
}

/** Branch und Nummer aus einem lesbaren Kopf; in Fassung 1 heißen und stehen sie anders. */
const branchOf = (/** @type {any} */ head) => (head?.schema_version === 1 ? head.head : head?.branch)
const numberOf = (/** @type {any} */ head) => (head?.schema_version === 1 ? head.number : head?.github?.number)
const identityOf = (/** @type {any} */ head) => identity([branchOf(head)], [numberOf(head)], [head.id])

/** Steht in einem Text für das Zeichen selbst. */
const ESCAPED = /\\(?:u([0-9a-f]{4})|x([0-9a-f]{2})|(["/]))/gi
const unescaped = (/** @type {string} */ text) =>
  text
    .replace(ESCAPED, (_, long, short, char) => char ?? String.fromCharCode(Number.parseInt(long ?? short, 16)))
    .replaceAll("''", "'")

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
  return [text, unescaped(text)].some((one) => whole.test(one.normalize('NFC')))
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
  // Eine neuere Fassung, als das Skript kennt, ist heil und gehört Minimap.
  const newer = Number.isInteger(version) && Number(version) > 3
  const possible = maybeRecord(one.file, one.text, { head, error })
  return {
    ...one,
    reason,
    head,
    error,
    possible,
    damaged: possible && !newer,
    ...(head ? identityOf(head) : identityIn(one.text))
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

const LOSSY = 'Der Kopf lässt sich nicht ohne Verlust neu schreiben'

/** Alle beschädigten Akten, auch die lesbaren, die kein Skript ohne Verlust schreiben könnte. @param {RecordFiles} files */
function damagedIn({ records, locked }) {
  const lossy = records.filter(({ text }) => isLossy(text))
  return [
    ...locked.filter(({ damaged }) => damaged),
    ...lossy.map(({ meta, ...one }) => ({ ...one, reason: LOSSY, ...identityOf(meta) }))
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
  const damaged = damagedIn(files).find((one) => one.branch === branch)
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
 * scheitert es nur, wenn sie den gewünschten nennt oder ihre Nummer in einer anderen Akte zu ihm gehört. Sonst nennt das
 * Ergebnis sie, je Akte eine Zeile.
 * @param {RecordFiles} files
 * @param {string} branch
 */
export function refuseNew(files, branch) {
  refuseSecond(files, branch)
  const linked = [...files.records.map(({ file, meta }) => ({ file, ...identityOf(meta) })), ...files.locked]
  return damagedIn(files).flatMap((one) => {
    if (one.branch !== undefined) return []
    if (mentions(one, branch))
      refuse(one, `${UNREAD}, und ${branch} steht darin: Es kann seine Akte sein, erst reparieren`)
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
