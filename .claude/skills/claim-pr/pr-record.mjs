#!/usr/bin/env node
// Schreibt den Datensatz eines PRs: .minimap/pull-requests/<id>.md. Der Datensatz ist der PR (lokal zuerst); GitHub
// ist eine Verknüpfung, die dazukommt. Die Logik steht in scripts/lib/pr-record.mjs, hier nur Dateien und Aufruf.
//
// Ohne GitHub (liest nichts von stdin):
//   node pr-record.mjs --new --title <titel> --branch <branch> [--base <ref>] [--owner <login>] [--worktree <pfad>]
//                      [--stage <stufe>] [--dir <worktree>]           legt den Datensatz an, gibt den Pfad aus
//   node pr-record.mjs --set --id <id> [--stage <stufe>] [--owner <login> | --event released]
//                      [--contributor <login>] [--worktree <pfad>] [--dir <worktree>]   ändert ihn
//                      [--block <verweis> [--reason <grund>] | --unblock <verweis|all>]  Blocker setzen oder lösen
//   node pr-record.mjs --migrate [--dir <checkout>]                  hebt Datensätze der Fassung 1 auf Fassung 2
// Mit GitHub (stdin: `gh pr view <pr> --json "$(node pr-record.mjs --fields)"`, mit --sync auch eine Liste):
//   … | node pr-record.mjs [--owner <login> | --event released | --contributor <login> | --sync]
//                          [--stage <stufe>] [--worktree <pfad>] [--id <id>] [--dir <worktree>]
// Den Datensatz findet das Skript über --id, die GitHub-Nummer, den Branch eines noch nicht verknüpften Datensatzes
// oder die Markierung `<!-- minimap-pr: <id> -->` in der Beschreibung; sonst legt es ihn an. Die Abschnitte
// „## Kommentare“, „## Übergaben“ und „## Mitarbeit“ bleiben; „## Kommentare auf GitHub“ spiegelt die Kommentare neu.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  FIELDS,
  STAGES,
  addLine,
  findRecord,
  idFromBody,
  mirrorOf,
  newMeta,
  parseRecord,
  renderRecord,
  updateMeta
} from '../../../scripts/lib/pr-record.mjs'

const FLAGS = ['new', 'set', 'migrate', 'sync', 'fields']
const argv = process.argv.slice(2)
const args = Object.fromEntries(
  argv.flatMap((arg, i) => (arg.startsWith('--') ? [[arg.slice(2), FLAGS.includes(arg.slice(2)) ? true : argv[i + 1]]] : []))
)
const now = new Date().toISOString()
const folder = join(args.dir ?? '.', '.minimap', 'pull-requests')

function fail(message) {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

function readRecords() {
  if (!existsSync(folder)) return []
  return readdirSync(folder)
    .filter((name) => name.endsWith('.md'))
    .map((name) => ({ file: join(folder, name), parsed: parseRecord(readFileSync(join(folder, name), 'utf8')) }))
    .filter((r) => r.parsed)
    .map((r) => ({ file: r.file, meta: r.parsed.meta, parsed: r.parsed }))
}

/** Schreibt unter <id>.md; eine Datei unter altem Namen (Fassung 1) wird umbenannt, damit Git die Spur behält. */
function write(meta, description, sections, mirror, previousFile) {
  mkdirSync(folder, { recursive: true })
  const file = join(folder, `${meta.id}.md`)
  if (previousFile && previousFile !== file) renameSync(previousFile, file)
  writeFileSync(file, renderRecord(meta, description, sections, mirror))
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
  const { owner, event, contributor, worktree, stage, block, reason, unblock } = args
  return { now, owner, event, contributor, worktree, stage, block, reason, unblock }
}

function create() {
  if (!args.title || !args.branch) fail('--new braucht --title und --branch')
  const meta = newMeta({ ...options(), title: args.title, branch: args.branch, base: args.base, stage: args.stage ?? 'ideation' })
  const template = join(args.dir ?? '.', 'PULL_REQUEST_TEMPLATE.md')
  const description = existsSync(template) ? readFileSync(template, 'utf8').replace(/<!--[\s\S]*?-->\n*/g, '').trim() : ''
  return write(meta, description, '', '', null)
}

function update() {
  const found = findRecord(readRecords(), { id: args.id })
  if (!found) fail(`Kein Datensatz mit der ID ${args.id}`)
  const meta = updateMeta(found.meta, null, options())
  return write(meta, found.parsed.description, withContributor(found.parsed.sections), '', found.file)
}

function migrateAll() {
  return readRecords()
    .filter((r) => !r.file.endsWith(`${r.meta.id}.md`) || !readFileSync(r.file, 'utf8').includes('schema_version: 2'))
    .map((r) => write(r.meta, r.parsed.description, r.parsed.sections, '', r.file))
}

function fromGitHub(pr) {
  const records = readRecords()
  const found = findRecord(records, { id: args.id, number: pr.number, branch: pr.headRefName, marker: idFromBody(pr.body) })
  const meta = updateMeta(found?.meta ?? null, pr, options())
  const description = (pr.body ?? '').trim()
  return write(meta, description, withContributor(found?.parsed.sections ?? ''), mirrorOf(pr.comments), found?.file ?? null)
}

checkStage()
if (args.fields) process.stdout.write(FIELDS)
else if (args.new) process.stdout.write(`${create()}\n`)
else if (args.set) process.stdout.write(`${update()}\n`)
else if (args.migrate) process.stdout.write(migrateAll().map((f) => `${f}\n`).join(''))
else {
  const input = JSON.parse(readFileSync(0, 'utf8'))
  for (const pr of Array.isArray(input) ? input : [input]) process.stdout.write(`${fromGitHub(pr)}\n`)
}
