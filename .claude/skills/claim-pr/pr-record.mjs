#!/usr/bin/env node
// Schreibt den Datensatz eines PRs: .minimap/pull-requests/<id>.md. Der Datensatz ist der PR (lokal zuerst); GitHub
// ist eine Verknüpfung, die dazukommt. Die Logik steht in scripts/lib/pr-record.mjs, hier nur Dateien und Aufruf.
//
// Ohne GitHub (liest nichts von stdin):
//   node pr-record.mjs --new --title <titel> --branch <branch> [--base <ref>] [--assignee <login>] [--worktree <pfad>]
//                      [--stage <stufe>] [--dir <worktree>]           legt den Datensatz an, gibt den Pfad aus
//   node pr-record.mjs --set --id <id> [--stage <stufe>] [--assignee <login> | --event released]
//                      [--contributor <login>] [--worktree <pfad>] [--dir <worktree>]   ändert ihn
//                      [--block <verweis> [--reason <grund>] | --unblock <verweis|all>]  Blocker setzen oder lösen
//   node pr-record.mjs --migrate [--dir <checkout>]                  hebt Datensätze der Fassungen 1 und 2 auf Fassung 3
//                      endet mit 1, wenn eine beschädigte Akte übrig bleibt; eine neuere Fassung übergeht es mit 0
// Mit GitHub (stdin: `gh pr view <pr> --json "$(node pr-record.mjs --fields)"`, mit --sync auch eine Liste):
//   … | node pr-record.mjs [--assignee <login> | --event released | --contributor <login> | --sync]
//                          [--stage <stufe>] [--worktree <pfad>] [--id <id>] [--dir <worktree>]
// Den Datensatz findet das Skript über --id, die GitHub-Nummer, den Branch eines noch nicht verknüpften Datensatzes
// oder die Markierung `<!-- minimap-pr: <id> -->` in der Beschreibung; sonst legt es ihn an. Felder, die ein Schritt
// nicht setzt, bleiben, ebenso die Abschnitte „## Kommentare“, „## Übergaben“ und „## Mitarbeit“; „## Kommentare auf
// GitHub“ spiegelt die Kommentare neu.
// Eine Datei, die sich nicht lesen lässt oder deren Fassung das Skript nicht kennt (4 schreibt nur Minimap), bleibt, wie
// sie ist; stderr nennt sie mit Grund. Meint der Aufruf sie, scheitert er und legt keine zweite Akte daneben an.
// Lesen und Schreiben einer Akte laufen unter einer Sperre für den Ordner (scripts/lib/record-file.mjs): Zwei Aufrufe
// warten aufeinander. Ändert ein anderes Programm die Akte dazwischen, scheitert der Aufruf und lässt sie, wie sie ist.
import { isUtf8 } from 'node:buffer'
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import {
  FIELDS,
  STAGES,
  addLine,
  emptyDescription,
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
} from '../../../scripts/lib/pr-record.mjs'
import { Refused, withRecordLock } from '../../../scripts/lib/record-file.mjs'

const FLAGS = ['new', 'set', 'migrate', 'sync', 'fields', 'triage']
const argv = process.argv.slice(2)
const args = Object.fromEntries(
  argv.flatMap((arg, i) => (arg.startsWith('--') ? [[arg.slice(2), FLAGS.includes(arg.slice(2)) ? true : argv[i + 1]]] : []))
)
const now = new Date().toISOString()
const folder = join(args.dir ?? '.', '.minimap', 'pull-requests')

function fail(message) {
  throw new Refused(message)
}

/** Fährt einen Schritt. Eine Ablehnung nennt stderr, und der Aufruf gilt als gescheitert; weitere Schritte laufen. */
function attempt(step) {
  try {
    step()
  } catch (error) {
    if (!(error instanceof Refused)) throw error
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  }
}

/** Fährt einen Schritt an einer Akte. Jeder Fehler darin gilt nur ihr: Er nennt sie, statt den Aufruf abzubrechen. */
function onRecord(name, step) {
  try {
    return step()
  } catch (error) {
    if (error instanceof Refused) throw error
    return fail(`${name}: Der Schritt passt nicht zu dieser Akte (${error.message})`)
  }
}

/** Schreibt eine Akte; gesetzt, solange `exclusively` läuft. */
let save

/**
 * Fährt Lesen und Schreiben ohne ein anderes Skript dazwischen. Den Ordner legt nur an, wer eine neue Akte schreiben
 * könnte (`creates`); ohne ihn gibt es nichts zu ändern.
 */
function exclusively(step, creates = false) {
  if (creates) mkdirSync(folder, { recursive: true })
  if (!existsSync(folder)) return step()
  return withRecordLock(folder, (write) => {
    save = write
    return step()
  })
}

function bytesOf(file) {
  try {
    return { bytes: readFileSync(file) }
  } catch (error) {
    return { reason: `Die Datei lässt sich nicht lesen (${error.code})` }
  }
}

function readFile(file) {
  const { bytes, reason } = bytesOf(file)
  if (!bytes) return { file, text: '', parsed: { reason } }
  const text = bytes.toString('utf8')
  return { file, bytes, text, parsed: isUtf8(bytes) ? readRecord(text) : { reason: 'Die Datei ist kein UTF-8' } }
}

/** Die Akten im Ordner: `records` kann das Skript schreiben, `locked` nicht. */
function readFolder() {
  const names = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.md')) : []
  const files = names.map((name) => readFile(join(folder, name)))
  return {
    records: files.filter((f) => f.parsed.meta).map((f) => ({ ...f, meta: f.parsed.meta })),
    locked: files.filter((f) => f.parsed.reason).map(({ file, parsed }) => ({ file, ...parsed }))
  }
}

/** Scheitert vor jedem Schreiben, wenn dabei etwas aus dem Kopf der gelesenen Akte verloren ginge. */
function refuseLossy({ file, text }) {
  if (isLossy(text)) fail(`${file}: Der Kopf lässt sich nicht ohne Verlust neu schreiben, die Datei bleibt unverändert`)
}

/** Gibt den Text einer Akte zurück; scheitert, wenn das Skript sie danach nicht lesen und wieder schreiben könnte. */
function readable(file, text) {
  if (readRecord(text).reason || isLossy(text)) fail(`${file}: Das Ergebnis ließe sich nicht wieder lesen, es wird nicht geschrieben`)
  return text
}

/** Ersetzt den Kopf einer gelesenen Akte in ihrer Datei; der Rest bleibt Zeichen für Zeichen. */
function replaceHead(record, meta) {
  refuseLossy(record)
  const text = readable(record.file, replaceFrontmatter(record.text, meta))
  save({ file: record.file, text, before: record.bytes })
}

function readRecords() {
  const { records, locked } = readFolder()
  for (const { file, reason } of locked) process.stderr.write(`${file}: ${reason}, übersprungen\n`)
  return { records, locked }
}

/** Branch und Nummer einer gesperrten Akte; in Fassung 1 heißen und stehen sie anders. */
const branchOf = (head) => (head?.schema_version === 1 ? head.head : head?.branch)
const numberOf = (head) => (head?.schema_version === 1 ? head.number : head?.github?.number)

/** Scheitert, wenn --id, die Markierung oder die GitHub-Nummer eine Akte nennt, die das Skript nicht schreibt. */
function refuseNamed(locked, { id, marker, number }) {
  const ids = [id, marker].filter(Boolean)
  const named = ({ file, head }) =>
    ids.some((name) => name === basename(file, '.md') || name === head?.id) ||
    (number !== undefined && numberOf(head) === number)
  const hit = locked.find(named)
  if (hit) fail(`${hit.file}: ${hit.reason}`)
}

/** Scheitert vor dem Anlegen, wenn eine solche Akte schon für denselben Branch steht. */
function refuseSecond(locked, branch) {
  const hit = locked.find(({ head }) => branch && !numberOf(head) && branchOf(head) === branch)
  if (hit) fail(`${hit.file}: ${hit.reason}; für den Branch ${branch} entsteht keine zweite Akte`)
}

/** Ob die Datei eine Akte sein kann: nach ihrem Namen, ihrer Fassung oder ihrer ID. Eine README ist keine. */
function maybeRecord({ file, head, error }) {
  if (/^(pr|\d+)-/.test(basename(file))) return true
  return head ? 'schema_version' in head || head.id === basename(file, '.md') : Boolean(error)
}

/** Ob eine gesperrte Akte beschädigt ist, statt nur neuer, als das Skript kennt: Die ist heil und gehört Minimap. */
const isDamaged = (one) => maybeRecord(one) && !(Number.isInteger(one.head?.schema_version) && one.head.schema_version > 3)

/** Ob der Kopf nicht sagt, zu welchem Pull Request er gehört. In Fassung 4 heißt kein Branch: Sie hat keinen. */
const isSilent = (head) => !head || (head.schema_version !== 4 && branchOf(head) === undefined && !numberOf(head))

/** Dasselbe, wenn eine solche Akte keinen Branch verrät. */
function refuseUnknown(locked, branch) {
  const silent = (one) => isSilent(one.head) && maybeRecord(one)
  const hit = locked.find(silent)
  if (hit) fail(`${hit.file}: ${hit.reason}; sie könnte die Akte für den Branch ${branch} sein, erst reparieren`)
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
  if (file !== previousFile && existsSync(file))
    fail(`${file}: ${readFile(file).parsed.reason ?? 'Hier steht schon eine andere Akte'}`)
  const text = readable(previousFile ?? file, renderRecord(meta, description, sections, mirror))
  save({ file, text, before: previous?.bytes, from: previousFile })
  return file
}

function withContributor(sections) {
  if (!args.contributor) return sections
  const line = `- ${now.slice(0, 10)} · ${args.contributor}${args.worktree ? ` · ${args.worktree}` : ''}`
  return addLine(sections, 'Mitarbeit', line)
}

function checkStage() {
  if (args.stage !== undefined && !STAGES.includes(args.stage)) fail(`Unbekannte Stufe „${args.stage}“: ${STAGES.join(', ')}`)
}

function options() {
  const { assignee, event, contributor, worktree, stage, block, reason, unblock } = args
  return { now, assignee, event, contributor, worktree, stage, block, reason, unblock }
}

function create() {
  if (!args.title || !args.branch) fail('--new braucht --title und --branch')
  refuseSecond(readFolder().locked, args.branch)
  const meta = newMeta({ ...options(), title: args.title, branch: args.branch, base: args.base, stage: args.stage ?? 'ideation' })
  const template = join(args.dir ?? '.', 'PULL_REQUEST_TEMPLATE.md')
  const description = existsSync(template) ? emptyDescription(readFileSync(template, 'utf8')) : ''
  return write(meta, description, '', '', null)
}

function update() {
  const { records, locked } = readRecords()
  refuseNamed(locked, { id: args.id })
  const found = findRecord(records, { id: args.id })
  if (!found) fail(`Kein Datensatz mit der ID ${args.id}`)
  return onRecord(found.file, () => {
    const meta = updateMeta(found.meta, null, options())
    return write(meta, found.parsed.description, withContributor(found.parsed.sections), '', found)
  })
}

function migrateAll() {
  const { records, locked } = readRecords()
  if (locked.some(isDamaged)) process.exitCode = 1
  for (const record of records) {
    const { file, meta, parsed } = record
    const step = () => {
      if (!file.endsWith(`${meta.id}.md`)) write(meta, parsed.description, parsed.sections, mirrorOf([]), record)
      else if (parsed.version !== meta.schema_version) replaceHead(record, meta)
      else return
      process.stdout.write(`${join(folder, `${meta.id}.md`)}\n`)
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
  process.stdout.write(`${found.file}\n`)
}

function fromGitHub(pr) {
  const { records, locked } = readRecords()
  const key = { id: args.id, number: pr.number, branch: pr.headRefName, marker: idFromBody(pr.body) }
  refuseNamed(locked, key)
  const found = findRecord(records, key)
  if (!found) {
    refuseSecond(locked, key.branch)
    refuseUnknown(locked, key.branch)
  }
  return onRecord(found?.file ?? `#${pr.number}`, () => {
    const meta = updateMeta(found?.meta ?? null, pr, options())
    const description = (pr.body ?? '').trim()
    return write(meta, description, withContributor(found?.parsed.sections ?? ''), mirrorOf(pr.comments), found)
  })
}

function main() {
  checkStage()
  if (args.fields) process.stdout.write(FIELDS)
  else if (args.new) process.stdout.write(`${exclusively(create, true)}\n`)
  else if (args.set) process.stdout.write(`${exclusively(update)}\n`)
  else if (args.migrate) exclusively(migrateAll)
  else {
    const input = JSON.parse(readFileSync(0, 'utf8'))
    const list = Array.isArray(input) ? input : [input]
    if (args.triage) exclusively(() => triage(list))
    else for (const pr of list) attempt(() => process.stdout.write(`${exclusively(() => fromGitHub(pr), true)}\n`))
  }
}

attempt(main)
