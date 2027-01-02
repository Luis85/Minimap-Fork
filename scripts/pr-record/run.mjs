// Der Ablauf des Skripts für die Akten der Pull Requests: Dateien lesen und schreiben, je Schalter ein Schritt. Die Regeln der
// Akte stehen in scripts/lib/pr-record.mjs; der Einstieg mit allen Aufrufen in scripts/package/pr-record-entry.mjs.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  FIELDS,
  STAGES,
  addLine,
  emptyDescription,
  featuresFrom,
  findRecord,
  idFromBody,
  isLossy,
  mirrorOf,
  newMeta,
  readRecord,
  renderRecord,
  replaceFrontmatter,
  triageMeta,
  updateMeta
} from '../lib/pr-record.mjs'
import { Refused, withRecordLock } from '../lib/record-file.mjs'
import { readRecordFile, readRecordFolder, refuseNamed, refuseNew, refuseSynced } from '../lib/record-folder.mjs'

const FLAGS = ['new', 'set', 'migrate', 'sync', 'fields', 'triage']

/** @typedef {{ input: () => string, out: (text: string) => void, err: (text: string) => void }} Io Was der Aufruf liest und meldet. */

// Der laufende Aufruf: `runRecord` setzt ihn, und jeder Schritt läuft synchron bis zum Ende.
/** @type {string[]} */
let argv = []
/** @type {Record<string, any>} Die Schalter als `true`, sonst der Wert dahinter. */
let args = {}
let now = ''
let folder = ''
let exitCode = 0
/** @type {Io} */
let io

/** @returns {never} */
function fail(message) {
  throw new Refused(message)
}

/** Fährt einen Schritt. Eine Ablehnung nennt stderr, und der Aufruf gilt als gescheitert; weitere Schritte laufen. */
function attempt(step) {
  try {
    step()
  } catch (error) {
    if (!(error instanceof Refused)) throw error
    io.err(`${error.message}\n`)
    exitCode = 1
  }
}

/** Fährt einen Schritt an einer Akte. Jeder Fehler darin gilt nur ihr: Er nennt sie, statt den Aufruf abzubrechen. */
function onRecord(name, step) {
  try {
    return step()
  } catch (error) {
    if (error instanceof Refused) throw error
    return fail(`${name}: Der Schritt passt nicht zu dieser Akte (${/** @type {Error} */ (error).message})`)
  }
}

/** Schreibt eine Akte; gesetzt, solange `exclusively` läuft. */
let save

/**
 * Fährt Lesen und Schreiben ohne ein anderes Skript dazwischen. Den Ordner legt nur an, wer eine neue Akte schreiben
 * könnte (`creates`), und scheitert er, bleibt keiner zurück; ohne ihn gibt es nichts zu ändern.
 */
function exclusively(step, creates = false) {
  if (!creates && !existsSync(folder)) return step()
  const locked = (write) => {
    save = write
    return step()
  }
  return withRecordLock(folder, locked, { creates })
}

/** Scheitert vor jedem Schreiben, wenn dabei etwas aus dem Kopf der gelesenen Akte verloren ginge. */
function refuseLossy({ file, text }) {
  if (isLossy(text))
    fail(`${file}: Der Kopf lässt sich nicht ohne Verlust neu schreiben, die Datei bleibt unverändert, erst reparieren`)
}

/** Gibt den Text einer Akte zurück; scheitert, wenn das Skript sie danach nicht lesen und wieder schreiben könnte. */
function readable(file, text) {
  if ('reason' in readRecord(text) || isLossy(text))
    fail(`${file}: Das Ergebnis ließe sich nicht wieder lesen, es wird nicht geschrieben`)
  return text
}

/** Ersetzt den Kopf einer gelesenen Akte in ihrer Datei; der Rest bleibt Zeichen für Zeichen. */
function replaceHead(record, meta) {
  refuseLossy(record)
  const text = readable(record.file, replaceFrontmatter(record.text, meta))
  save({ file: record.file, text, before: record.bytes })
}

function readRecords() {
  const files = readRecordFolder(folder)
  for (const { file, reason } of files.locked) io.err(`${file}: ${reason}, übersprungen\n`)
  return files
}

/**
 * Schreibt unter <id>.md; eine Datei unter altem Namen (Fassung 1) wird umbenannt, damit Git die Spur behält. Ersetzt nur
 * die Datei, aus der die Akte stammt (`previous`).
 */
function write(meta, description, sections, mirror, previous) {
  const previousFile = previous?.file
  if (previous) refuseLossy(previous)
  const file = join(folder, `${meta.id}.md`)
  if (!/^[a-z0-9][\w.-]*$/i.test(meta.id ?? '')) fail(`${previousFile ?? file}: „${meta.id}“ ist keine ID einer Akte`)
  if (file !== previousFile && existsSync(file)) {
    const { parsed } = readRecordFile(file)
    fail(`${file}: ${'reason' in parsed ? parsed.reason : 'Hier steht schon eine andere Akte'}`)
  }
  const text = readable(previousFile ?? file, renderRecord(meta, description, sections, mirror, previous?.text))
  save({ file, text, before: previous?.bytes, from: previousFile })
  return file
}

function withContributor(sections) {
  if (!args.contributor) return sections
  const line = `- ${now.slice(0, 10)} · ${args.contributor}${args.worktree ? ` · ${args.worktree}` : ''}`
  return addLine(sections, 'Mitarbeit', line)
}

function checkStage() {
  if (args.stage !== undefined && !STAGES.includes(args.stage))
    fail(`Unbekannte Stufe „${args.stage}“: ${STAGES.join(', ')}`)
}

/** Ohne Wert dahinter ist unklar, was gemeint ist: `""` heißt „bewusst keinem“. */
function features() {
  if (!argv.includes('--features')) return undefined
  if (args.features === undefined || args.features.startsWith('--')) fail('--features braucht Namen oder ""')
  try {
    return featuresFrom(args.features)
  } catch (error) {
    return fail(/** @type {Error} */ (error).message)
  }
}

function options() {
  const { assignee, event, contributor, worktree, stage, block, reason, unblock } = args
  return { now, assignee, event, contributor, worktree, stage, features: features(), block, reason, unblock }
}

function create() {
  if (!args.title || !args.branch) fail('--new braucht --title und --branch')
  const notices = refuseNew(readRecordFolder(folder), args.branch)
  const meta = newMeta({
    ...options(),
    title: args.title,
    branch: args.branch,
    base: args.base,
    stage: args.stage ?? 'ideation'
  })
  const template = join(args.dir ?? '.', 'PULL_REQUEST_TEMPLATE.md')
  const description = existsSync(template) ? emptyDescription(readFileSync(template, 'utf8')) : ''
  const file = write(meta, description, '', '', null)
  for (const notice of notices) io.err(`${notice}\n`)
  return file
}

function update() {
  const { records, locked } = readRecords()
  const found = findRecord(records, { id: args.id })
  refuseNamed(locked, { id: args.id }, found)
  if (!found) fail(`Kein Datensatz mit der ID ${args.id}`)
  return onRecord(found.file, () => {
    const meta = updateMeta(found.meta, null, options())
    return write(meta, found.parsed.description, withContributor(found.parsed.sections), '', found)
  })
}

function migrateAll() {
  const { records, locked } = readRecords()
  if (locked.some((one) => one.damaged)) exitCode = 1
  for (const record of records) {
    const { file, meta, parsed } = record
    const step = () => {
      if (!file.endsWith(`${meta.id}.md`)) write(meta, parsed.description, parsed.sections, mirrorOf([]), record)
      else if (parsed.version !== meta.schema_version) replaceHead(record, meta)
      else return
      io.out(`${join(folder, `${meta.id}.md`)}\n`)
    }
    attempt(() => onRecord(file, step))
  }
}

// --triage liest die REST-Liste der offenen PRs, ohne einzelne Beschreibungen oder Kommentare abzurufen.
function triage(input) {
  const { records } = readRecords()
  for (const pr of input.flat()) {
    const [found, ...others] = records.filter((r) => r.meta.github?.number === pr.number)
    attempt(() => {
      if (!found || others.length) fail(`#${pr.number} separat prüfen`)
      onRecord(found.file, () => triageOne(found, pr))
    })
  }
}

function triageOne(found, pr) {
  const meta = triageMeta(found.meta, pr, now)
  if (!meta) fail(`#${pr.number} separat prüfen`)
  if (meta === found.meta) return
  replaceHead(found, meta)
  io.out(`${found.file}\n`)
}

function fromGitHub(pr) {
  const files = readRecords()
  const { records, locked } = files
  const key = { id: args.id, number: pr.number, branch: pr.headRefName, marker: idFromBody(pr.body) }
  const found = findRecord(records, key)
  refuseNamed(locked, key, found)
  if (!found) refuseSynced(files, key.branch)
  return onRecord(found?.file ?? `#${pr.number}`, () => {
    const meta = updateMeta(found?.meta ?? null, pr, options())
    const description = (pr.body ?? '').trim()
    return write(meta, description, withContributor(found?.parsed.sections ?? ''), mirrorOf(pr.comments), found)
  })
}

function main() {
  checkStage()
  if (args.fields) io.out(FIELDS)
  else if (args.new) io.out(`${exclusively(create, true)}\n`)
  else if (args.set) io.out(`${exclusively(update)}\n`)
  else if (args.migrate) exclusively(migrateAll)
  else {
    const input = JSON.parse(io.input())
    const list = Array.isArray(input) ? input : [input]
    if (args.triage) exclusively(() => triage(list))
    else for (const pr of list) attempt(() => io.out(`${exclusively(() => fromGitHub(pr), true)}\n`))
  }
}

/**
 * Führt einen Aufruf aus und gibt seinen Exit-Code zurück. Die Schalter stehen im Kopf von
 * scripts/package/pr-record-entry.mjs.
 * @param {string[]} given @param {Io} outside
 */
export function runRecord(given, outside) {
  argv = given
  args = Object.fromEntries(
    argv.flatMap((arg, i) =>
      arg.startsWith('--') ? [[arg.slice(2), FLAGS.includes(arg.slice(2)) ? true : argv[i + 1]]] : []
    )
  )
  now = new Date().toISOString()
  folder = join(args.dir ?? '.', '.minimap', 'pull-requests')
  exitCode = 0
  io = outside
  attempt(main)
  return exitCode
}
