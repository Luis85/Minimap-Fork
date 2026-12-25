/** Der Befehl `npm run leitstand` ohne Prozess und Ausgabe: liest die Argumente und ruft die Module. */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { asObject } from '../../src/shared/util/as-object.ts'
import { findBrowser } from '../diagrams/browser.mjs'
import { applyAll, type Change, CHANGES, type Field } from './aendern.ts'
import { readExport, sortInbox } from './antworten.ts'
import { build } from './bauen.ts'
import { TEXT } from './beschriftung.ts'
import { findRun, readDepartment, readRun, Refusal, type RunFile, writeRun } from './dateien.ts'
import { type Repository, repositoryAt } from './git.ts'
import { overview } from './rechnen.ts'
import { toText } from './text.ts'
import { countStrands, standsOf, type StrandCount } from './zaehlen.ts'

interface Result {
  out: string
  err: string
  exitCode: 0 | 1 | 2
}

/** Was von außen kommt und Tests ersetzen. */
export interface Surroundings {
  stdin?: () => string
  now?: () => number
  browser?: () => string | undefined
}

interface Context {
  root: string
  /** Was hinter dem Befehl steht, ohne Optionen. */
  words: string[]
  values: Record<string, unknown>
  stdin: () => string
  now: number
  browser: () => string | undefined
}

interface Command {
  usage: string
  what: string
  options?: Readonly<Record<string, Field>>
  run(context: Context): string | Result | Promise<string | Result>
}

const iso = (now: number): string => `${new Date(now).toISOString().slice(0, 19)}Z`
const done = (out: string, exitCode: 0 | 1): Result => ({ out, err: '', exitCode })
/** Ein falscher Aufruf, anders als ein Fehler in den Dateien: Exit 2 mit der Hilfe zum Befehl. */
class Misuse extends Error {}

const runPath = ({ root, values }: Context): string =>
  typeof values['lauf'] === 'string' ? resolve(root, values['lauf']) : findRun(root)

function readAll({ file, run }: RunFile) {
  const repository = repositoryAt(dirname(file))
  return { repository, departments: run.departments.map((entry) => readDepartment(entry, repository.read)) }
}

function look(context: Context) {
  const file = readRun(runPath(context))
  const { repository, departments } = readAll(file)
  const { main } = file.run
  const behind = main
    ? standsOf(file.run).map((one) => ({ ...one, main, commits: repository.behind(one.stand, main) }))
    : []
  return { file, repository, departments, state: overview(file.run, departments, { now: context.now, behind }) }
}

function parsedInput(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new Refusal('Die Eingabe ist kein gültiges JSON.')
  }
}

/** Ändert `lauf.json` in einem Zug und gibt die Zeilen aus, die sagen, was sich änderte. */
function edit(context: Context, change: (file: RunFile) => string[]): string {
  const file = readRun(runPath(context))
  const lines = change(file)
  writeRun(file.file, file.raw)
  return lines.join('\n')
}

/** Der Eintrag für `Change.apply` aus der Kommandozeile; `-` nimmt weitere Felder als JSON von der Eingabe. */
function itemFrom(name: string, { words, values, stdin }: Context): unknown {
  const rest = words.filter((word) => word !== '-')
  const input = words.includes('-') ? parsedInput(stdin()) : undefined
  if (name === 'geschafft') return [...rest, ...(Array.isArray(input) ? input : [])]
  const fields = Object.fromEntries(Object.entries(values).filter(([option]) => option !== 'lauf'))
  const first = rest[0] === undefined ? {} : { [name === 'kosten' ? 'usd' : 'id']: rest[0] }
  if (rest.length > 1 || (rest.length && ['kurz', 'vorhaben'].includes(name)))
    throw new Misuse(`Zu viel im Aufruf: ${rest.at(-1)}`)
  return { ...asObject(input), ...first, ...fields }
}

const changeCommand = (name: string, { usage, what, fields, apply }: Change): Command => ({
  usage,
  what,
  options: {
    ...fields,
    ...(/<(?:id|strang)>/.test(usage) && {
      entfernen: { key: '', label: 'nimmt den Eintrag heraus', type: 'flag' },
      zuerst: { key: '', label: 'stellt den Eintrag an den Anfang', type: 'flag' }
    })
  },
  run: (context) => edit(context, ({ raw }) => [apply(raw, itemFrom(name, context), iso(context.now))])
})

function create(context: Context): string {
  const { root, words, now } = context
  const file = resolve(root, words[0] ?? '')
  if (!words[0]?.endsWith('.json')) throw new Misuse('Es fehlt die Datei, etwa .scratch/<bereich>/factory/lauf.json')
  if (existsSync(file)) throw new Refusal(`${words[0]} gibt es schon.`)
  const raw = {
    title: '',
    goal: '',
    summary: { updated: iso(now), headline: '', where: [], stuck: [] },
    strands: [],
    departments: [],
    packages: [],
    questions: [],
    recent: []
  }
  applyAll(raw, { vorhaben: itemFrom('vorhaben', { ...context, words: [] }) }, iso(now))
  writeRun(file, raw)
  return `${words[0]} angelegt.`
}

const NO_TICKETS =
  'Kein Strang und kein Meilenstein nennt seine Tickets. Setzen mit: meilenstein <strang>/<nummer> --tickets <bereich>/<nummer> …'

const named = (what: string, ids: readonly string[]): string[] => (ids.length ? [`  ${what}: ${ids.join(', ')}`] : [])

/** Trägt die Metriken eines Strangs ein. Der Satz dazu (`next`) und umbenannte Bereiche bleiben, alles Gezählte ist neu. */
function writeMetrics(strand: Record<string, unknown>, { metrics }: StrandCount): string[] {
  const { counting, text } = TEXT
  if (!metrics) return [`  ${counting.partial}`]
  const { ready, held, yours, criteria, areas } = metrics
  const { ready: before, criteria: _, areas: old, ...rest } = asObject(strand['metrics'])
  const title = (id: string): unknown =>
    (Array.isArray(old) ? old : []).map(asObject).find((one) => one['id'] === id)?.['title']
  strand['metrics'] = {
    ...rest,
    ready: ready.length,
    yours: yours.length,
    ...(criteria && { criteria }),
    ...(areas.length && { areas: areas.map((area) => ({ ...area, title: title(area.id) ?? area.title })) })
  }
  const parts = [text.ready(ready.length), text.yours(yours.length)]
  if (criteria) parts.push(text.criteria(criteria.done, criteria.total))
  return [
    counting.strand(String(strand['title']), parts),
    ...named(counting.ready, ready),
    ...named(counting.held, held),
    ...named(counting.yours, yours),
    ...(rest['next'] && before !== ready.length ? [`  ${counting.next}`] : [])
  ]
}

function writeCounts({ raw, run }: RunFile, counted: StrandCount): string[] {
  const { counting } = TEXT
  const { strand: at, milestones, own } = counted
  const strand = run.strands[at]
  const lines = milestones.flatMap(({ milestone, counts, unknown, ambiguous }) => {
    const one = strand?.milestones[milestone]
    const item = { id: `${strand?.id ?? at + 1}/${milestone + 1}`, ...counts }
    return [
      ...applyAll(raw, { meilenstein: item }, '').map((line) => `${line} (${one?.title})`),
      ...named(counting.missing(one?.stand ?? strand?.stand ?? run.stand ?? ''), unknown),
      ...named(counting.ambiguous, ambiguous)
    ]
  })
  const strands = raw['strands']
  const target = asObject(Array.isArray(strands) ? strands[at] : undefined)
  if (own) Object.assign(target, own.counts)
  return [
    ...lines,
    ...writeMetrics(target, counted),
    // Ohne Meilensteine sagt der Strang selbst, was fehlt; mit ihnen genügt, was in keinem steht.
    ...(milestones.length ? named(counting.outside, own?.outside ?? []) : []),
    ...(own && !milestones.length ? named(counting.missing(strand?.stand ?? run.stand ?? ''), own.unknown) : []),
    ...(own && !milestones.length ? named(counting.ambiguous, own.ambiguous) : [])
  ]
}

function count(context: Context): string {
  return edit(context, (file) => {
    const { repository, departments } = readAll(file)
    const { run } = file
    requireBranches(repository, [
      ...(standsOf(run).length ? standsOf(run).map(({ stand }) => stand) : [run.stand]),
      run.main
    ])
    const counted = countStrands(run, departments, repository)
    return counted.length ? counted.flatMap((one) => writeCounts(file, one)) : [NO_TICKETS]
  })
}

function requireBranches(repository: Repository, refs: readonly (string | null | undefined)[]): void {
  for (const ref of refs) {
    if (!ref)
      throw new Refusal('Stand- und Haupt-Branch fehlen. Setzen mit: vorhaben --stand <branch> --haupt <branch>')
    if (!repository.knows(ref))
      throw new Refusal(`Den Branch „${ref}“ kennt Git hier nicht. Erst git fetch, dann noch einmal.`)
  }
}

function answers(context: Context): string {
  const { root, words, now } = context
  if (!words.length) throw new Misuse('Es fehlt die Datei mit dem Export der Datenbank.')
  const documents = words.flatMap((word) => {
    const file = resolve(root, word)
    if (!existsSync(file)) throw new Refusal(`${word} gibt es nicht.`)
    return readExport(readFileSync(file, 'utf8'))
  })
  const { file, state } = look(context)
  const inbox = sortInbox(documents, file.run, state.questions, iso(now))
  const { answers: entered, pace } = inbox
  if (entered.length || (pace && pace !== file.run.pace)) {
    applyAll(file.raw, { ...(pace && { vorhaben: { tempo: pace } }), frage: entered }, iso(now))
    writeRun(file.file, file.raw)
  }
  if (!inbox.lines.length) return `Nichts Neues in ${documents.length} Dokumenten.`
  return [
    ...inbox.lines,
    '',
    'Quittungen für db_write, sobald lauf.json gepusht und Tempo und Nachrichten befolgt sind (ergebnis anpassen):',
    ...batches(inbox.receipts).map((ops) => JSON.stringify(ops))
  ].join('\n')
}

/** Ein Aufruf von `db_write` nimmt höchstens 50. */
const batches = <T>(items: readonly T[], size = 50): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, at) => items.slice(at * size, (at + 1) * size))

const COMMANDS: Readonly<Record<string, Command>> = {
  neu: {
    usage: 'neu <datei>',
    what: 'legt lauf.json für ein Vorhaben an',
    options: CHANGES['vorhaben']?.fields ?? {},
    run: create
  },
  ...Object.fromEntries(Object.entries(CHANGES).map(([name, change]) => [name, changeCommand(name, change)])),
  aendern: {
    usage: 'aendern < änderungen.json',
    what: 'mehrere Änderungen auf einmal als JSON von der Eingabe: {"kurz": {…}, "frage": [{"id": …}], "geschafft": […]}; Felder heißen wie die Optionen',
    run: (context) => edit(context, ({ raw }) => applyAll(raw, parsedInput(context.stdin()), iso(context.now)))
  },
  zaehlen: {
    usage: 'zaehlen',
    what: 'rechnet gebaut, belegt, baubar, Kriterien und Bereiche aus den Tickets der Stränge und Meilensteine; vorher git fetch',
    run: count
  },
  antworten: {
    usage: 'antworten <export> …',
    what: 'trägt Antworten aus dem Export der Artefakt-Datenbank ein, zeigt Tempo und Nachrichten und gibt die Quittungen aus',
    run: answers
  },
  pruefen: {
    usage: 'pruefen',
    what: 'prüft alle Laufdateien und nennt Auffälliges; Exit 1 bei einer unlesbaren Datei oder kaputten Angabe',
    run(context) {
      const { state, departments } = look(context)
      const broken = departments.some((one) => one.problem !== undefined || one.warnings?.length)
      return done(state.warnings.join('\n') || 'Alles lesbar, nichts auffällig.', broken ? 1 : 0)
    }
  },
  zeigen: {
    usage: 'zeigen',
    what: 'der Stand als Text; Exit 1, wenn die Laufdatei eines Fachbereichs fehlt',
    options: { json: { key: '', label: 'alles als JSON', type: 'flag' } },
    run(context) {
      const { state, departments } = look(context)
      const out = context.values['json'] ? JSON.stringify(state, null, 2) : toText(state)
      return done(out, departments.some((one) => one.problem !== undefined) ? 1 : 0)
    }
  },
  bauen: {
    usage: 'bauen <ordner>',
    what: 'schreibt index.html und leitstand.pdf in den Ordner und sagt, was zu veröffentlichen ist',
    async run(context) {
      const folder = context.words[0]
      if (!folder) throw new Misuse('Es fehlt der Ordner.')
      const { state } = look(context)
      const built = await build(state, resolve(context.root, folder), context.browser())
      return [built, ...state.warnings.map((one) => `Auffällig: ${one}`)].join('\n')
    }
  }
}

const HEAD = 'Aufruf: npm run leitstand -- <befehl> [--lauf <lauf.json>]'
const optionLine = ([name, { label, type }]: [string, Field]): string => {
  const value = { text: ' <text>', number: ' <zahl>', list: ' <text> (mehrfach)', flag: '' }[type ?? 'text']
  return `  --${name}${value}  ${label}`
}

function help(name?: string): string {
  const command = name === undefined ? undefined : COMMANDS[name]
  if (!command) {
    const width = Math.max(...Object.values(COMMANDS).map(({ usage }) => usage.length))
    const lines = Object.values(COMMANDS).map(({ usage, what }) => `  ${usage.padEnd(width)}  ${what}`)
    return [HEAD, ...lines, 'Hilfe je Befehl: npm run leitstand -- <befehl> --hilfe'].join('\n')
  }
  const isChange = name !== undefined && Object.hasOwn(CHANGES, name)
  return [
    `Aufruf: npm run leitstand -- ${command.usage}`,
    `  ${command.what}`,
    ...Object.entries(command.options ?? {}).map(optionLine),
    ...(isChange ? ['  -  weitere Felder als JSON von der Eingabe', '  Ein leerer Text nimmt die Angabe heraus.'] : []),
    '  --lauf <datei>  welche lauf.json; ohne Angabe die eine unter .scratch/*/factory/'
  ].join('\n')
}

function parse(args: string[], options: Readonly<Record<string, Field>>) {
  const known = Object.fromEntries(
    Object.entries(options).map(([name, { type }]) => [
      name,
      { type: type === 'flag' ? ('boolean' as const) : ('string' as const), multiple: type === 'list' }
    ])
  )
  try {
    const { values, positionals } = parseArgs({
      args,
      options: { ...known, lauf: { type: 'string' }, hilfe: { type: 'boolean' } },
      allowPositionals: true
    })
    return { values: values as Record<string, unknown>, words: positionals }
  } catch (error) {
    const option = /'(-[^' ]*)/.exec(error instanceof Error ? error.message : '')?.[1]
    throw new Misuse(option ? `Mit „${option}“ stimmt etwas nicht.` : 'Das verstehe ich nicht.')
  }
}

const readStdin = (): string => readFileSync(0, 'utf8')

async function execute(name: string, command: Command, args: string[], root: string, around: Surroundings) {
  const { values, words } = parse(args, command.options ?? {})
  if (values['hilfe']) return help(name)
  const { stdin = readStdin, now = Date.now, browser = findBrowser } = around
  return command.run({ root, words, values, stdin, now: now(), browser: () => browser() })
}

export async function leitstand(args: string[], root: string, around: Surroundings = {}): Promise<Result> {
  const [name = 'hilfe', ...rest] = args
  if (['hilfe', '--hilfe', '--help'].includes(name)) return done(help(rest[0]), 0)
  const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : undefined
  if (!command) return { out: '', err: `„${name}“ gibt es nicht.\n\n${help()}`, exitCode: 2 }
  try {
    const result = await execute(name, command, rest, root, around)
    return typeof result === 'string' ? done(result, 0) : result
  } catch (error) {
    if (error instanceof Misuse) return { out: '', err: `${error.message}\n\n${help(name)}`, exitCode: 2 }
    if (error instanceof Refusal) return { out: '', err: error.message, exitCode: 1 }
    throw error
  }
}
