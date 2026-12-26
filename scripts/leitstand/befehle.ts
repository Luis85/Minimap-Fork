/** Der Befehl `npm run leitstand` ohne Prozess und Ausgabe: liest die Argumente und ruft die Module. */
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { asObject } from '../../src/shared/util/as-object.ts'
import { findBrowser } from '../diagrams/browser.mjs'
import { applyAll, type Change, CHANGES, type Field } from './aendern.ts'
import { isExport, readExport, sortInbox, strangeIn } from './antworten.ts'
import { build } from './bauen.ts'
import { TEXT } from './beschriftung.ts'
import { exclusive, findRun, readDepartment, readRun, Refusal, type RunFile, writeRun } from './dateien.ts'
import { enterCounts } from './eintragen.ts'
import { misnamedInRun } from './feldnamen.ts'
import { type Repository, repositoryAt } from './git.ts'
import { parseJson } from './json.ts'
import { enterQuota } from './kontingent-eintragen.ts'
import { readQuota } from './kontingent-lesen.ts'
import { noticeSentence } from './kontingent-text.ts'
import { isAccount, momentOf } from './kontingent.ts'
import { handNumbers } from './kurzfassung.ts'
import { briefOf } from './kurzfassung-sicht.ts'
import { readability } from './pflege.ts'
import { type Process, processOf } from './prozess.ts'
import { viewOf } from './prozess-saetze.ts'
import { overview } from './rechnen.ts'
import { architectureGap, enterArchitecture } from './schaubild.ts'
import { toText } from './text.ts'
import { type Course, courseOf } from './verlauf.ts'
import { historyAt } from './verlauf-git.ts'
import { builtTimes, countStrands, plannedTickets, repeatedTickets, standsOf } from './zaehlen.ts'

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
  /** Der Ordner dieses Moduls; das Bündel liegt woanders und bekommt ihn gesagt. */
  source?: string
}

interface Context {
  source: string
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

/** Dieselbe Zeit noch einmal: Mit ihr ergeben gleiche Dateien und Commits dieselbe Ausgabe. */
const CLOCK: Readonly<Record<string, Field>> = {
  jetzt: { key: '', label: 'dieser Zeitpunkt statt der Uhr', example: '2026-01-05T12:00:00Z' }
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
  const shallow = !!main && repository.isShallow()
  const behind =
    main && !shallow
      ? standsOf(file.run).map((one) => ({ ...one, main, commits: repository.behind(one.stand, main) }))
      : []
  return { file, departments, state: overview(file.run, departments, { now: context.now, behind, shallow }) }
}

/**
 * Der Prozess aus der Geschichte der Laufdateien, zum selben Zeitpunkt wie der Stand. Ohne Pakete gibt es keinen Weg, den
 * er zeigen könnte.
 */
function processIn({ file, departments }: ReturnType<typeof look>, now: number): Process | undefined {
  const folder = dirname(file.file)
  const place = repositoryAt(folder).placeOf(basename(file.file))
  const course: Course = place
    ? courseOf(place, historyAt(folder), now)
    : { moments: [], gaps: [{ reason: 'no-snapshots' }] }
  const process = processOf(course, file.run, departments, now)
  return process.names.packages.size ? process : undefined
}

function parsedInput(text: string): unknown {
  const read = parseJson(text)
  if (read.problem !== undefined) throw new Refusal(`Die Eingabe ist ${read.problem}.`)
  return read.value
}

/** Ändert `lauf.json` in einem Zug und gibt die Zeilen aus, die sagen, was sich änderte. */
function edit(context: Context, change: (file: RunFile) => string[]): string {
  const path = runPath(context)
  return exclusive(path, () => {
    const file = readRun(path)
    const lines = change(file)
    writeRun(file.file, file.raw)
    return lines.join('\n')
  })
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
      zuerst: { key: '', label: 'stellt den Eintrag an den Anfang', type: 'flag' },
      nach: { key: '', label: 'stellt den Eintrag hinter den mit dieser id' }
    })
  },
  run(context) {
    // Erst die Eingabe, dann die Sperre: Wer tippt, hält niemanden auf.
    const item = itemFrom(name, context)
    return edit(context, ({ raw }) => [apply(raw, item, iso(context.now))])
  }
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

function count(context: Context): string {
  return edit(context, (file) => {
    const { repository, departments } = readAll(file)
    const { run } = file
    const stands = standsOf(run).map(({ stand }) => stand)
    if (repository.isShallow()) throw new Refusal(TEXT.counting.shallow)
    requireBranches(repository, [...(stands.length ? stands : [run.stand]), run.main])
    const counted = countStrands(run, departments, repository)
    if (!counted.length) return [TEXT.counting.none]
    const repeated = repeatedTickets(run)
    const times = builtTimes(counted)
    if (Object.keys(times).length) file.raw['builtAt'] = times
    else delete file.raw['builtAt']
    return [
      ...counted.flatMap((one) => enterCounts(file, one)),
      ...enterArchitecture(file, plannedTickets(counted)),
      ...(repeated.length ? [`${TEXT.counting.repeated}: ${repeated.join(', ')}`] : [])
    ]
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

/** Hinweise zu den Sätzen selbst, für den, der den Leitstand führt; auf der Seite stehen sie nicht. */
const byHand = ({ file, state }: ReturnType<typeof look>): string[] => [
  ...handNumbers(file.run, { tickets: state.progress.total > 0, quota: state.quota.windows.length > 0 }),
  ...readability(file.run, state),
  ...architectureGap(state.architecture, state.progress)
]

/** Trägt ein, was die Exporte über Kontingent und Kosten sagen. In der Cloud kennt `get_usage` keines: kein Fehler. */
function quota(context: Context): Result {
  const { root, words, values, now } = context
  if (!words.length) throw new Misuse('Es fehlt die Datei mit der Antwort von list_events, get_session oder get_usage.')
  const account = typeof values['abo'] === 'string' ? values['abo'] : undefined
  if (account !== undefined && !isAccount(account))
    throw new Misuse('--abo: erwartet einen Namen, höchstens 60 Zeichen und keine Adresse.')
  const files = words.map((name) => ({ name, text: readExportFile(resolve(root, name), name) }))
  const reading = readQuota(files, { at: now, ...(account && { account }) })
  // Andere Ereignisse stehen in jedem Export; sie zu nennen, hülfe niemandem.
  const err = reading.notices
    .filter(({ reason }) => reason !== 'other-kind')
    .map(noticeSentence)
    .join('\n')
  const found = reading.measurements.length + reading.costs.length > 0
  const expected = reading.notices.some(({ reason }) => reason === 'not-available')
  if (!found)
    return { out: [TEXT.quota.none, ...reading.more.map(TEXT.quota.more)].join('\n'), err, exitCode: expected ? 0 : 1 }
  const out = edit(context, (file) => {
    const { departments } = readAll(file)
    const lines = enterQuota(file, departments, reading, now)
    const { progress } = overview(file.run, departments, { now })
    const untimed = progress.built - Object.keys(file.run.builtAt ?? {}).length
    return [...lines, ...(untimed > 0 ? [TEXT.quota.untimed(untimed)] : [])]
  })
  return { out, err, exitCode: 0 }
}

function readExportFile(file: string, word: string): string {
  try {
    return readFileSync(file, 'utf8')
  } catch (error) {
    throw new Refusal(fileProblem(error, word) ?? `${word} lässt sich nicht lesen.`)
  }
}

function exportsOf({ root, words }: Context) {
  if (!words.length) throw new Misuse('Es fehlt die Datei mit dem Export der Datenbank.')
  const read = words.map((word) => {
    const file = resolve(root, word)
    if (!existsSync(file)) throw new Refusal(`${word} gibt es nicht.`)
    const text = readExportFile(file, word)
    if (!isExport(text))
      throw new Refusal(`${word} enthält kein Dokument der Datenbank. Erwartet: db_list mit as_file.`)
    return { text, strange: strangeIn(text).map((place) => (words.length > 1 ? `${word} ${place}` : place)) }
  })
  return { documents: read.flatMap(({ text }) => readExport(text)), strange: read.flatMap(({ strange }) => strange) }
}

const strangeLine = (places: readonly string[]): string[] =>
  places.length
    ? [`${places.length === 1 ? '1 Dokument' : `${places.length} Dokumente`} nicht verstanden: ${places.join(', ')}`]
    : []

function answers(context: Context): string {
  const { documents, strange } = exportsOf(context)
  const now = iso(context.now)
  const inbox = exclusive(runPath(context), () => {
    const { file, state } = look(context)
    const sorted = sortInbox(documents, file.run, state, now)
    const { answers: entered, pace } = sorted
    if (entered.length || (pace && pace !== file.run.pace)) {
      applyAll(file.raw, { ...(pace && { vorhaben: { tempo: pace } }), frage: entered }, now)
      writeRun(file.file, file.raw)
    }
    return sorted
  })
  if (!inbox.lines.length)
    return [`Nichts Neues in ${documents.length} Dokumenten.`, ...strangeLine(strange)].join('\n')
  return [
    ...inbox.lines,
    ...strangeLine(strange),
    '',
    'Quittungen für db_write, sobald lauf.json gepusht und Tempo und Nachrichten befolgt sind (ergebnis anpassen):',
    ...batches(inbox.receipts).map((ops) => JSON.stringify(ops))
  ].join('\n')
}

/** Ein Aufruf von `db_write` nimmt höchstens 50. */
const batches = <T>(items: readonly T[], size = 50): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, at) => items.slice(at * size, (at + 1) * size))

/** Der Stand als JSON; vom Prozess, was die Seite sagt, ohne ihre festen Beschriftungen. */
function asJson(state: ReturnType<typeof overview>, process: Process | undefined): string {
  const said = process && viewOf(process)
  const { text: _, ...view } = said ?? { text: undefined }
  const { status, questions: _questions, ...brief } = briefOf(state, said, TEXT.page)
  const summary = { ...state.summary, status, brief }
  return JSON.stringify({ ...state, summary, ...(process && { process: view }) }, null, 2)
}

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
    run(context) {
      const changes = parsedInput(context.stdin())
      return edit(context, ({ raw }) => applyAll(raw, changes, iso(context.now)))
    }
  },
  zaehlen: {
    usage: 'zaehlen',
    what: 'rechnet gebaut, belegt, baubar, Kriterien und Bereiche aus den Tickets der Stränge und Meilensteine; vorher git fetch',
    run: count
  },
  kontingent: {
    usage: 'kontingent <export> …',
    what: 'trägt Verbrauch des Abos und Kosten je Sitzung aus den Antworten von list_events, get_session und get_usage ein; mehrfach dieselbe Datei ändert nichts',
    options: {
      abo: { key: '', label: 'Name des Abos, nötig bei zwei Abos eines Anbieters' },
      jetzt: { key: '', label: 'wann get_usage antwortete, wenn nicht eben', example: '2026-01-05T12:00:00Z' }
    },
    run: quota
  },
  antworten: {
    usage: 'antworten <export> …',
    what: 'trägt Antworten und Tempo aus dem Export der Artefakt-Datenbank ein, zeigt Nachrichten und gibt die Quittungen aus',
    run: answers
  },
  pruefen: {
    usage: 'pruefen',
    what: 'prüft alle Laufdateien und nennt Auffälliges; Exit 1 bei einer unlesbaren Datei oder kaputten Angabe',
    options: CLOCK,
    run(context) {
      const seen = look(context)
      const { file, state, departments } = seen
      const broken =
        misnamedInRun(file.run).length || departments.some((one) => one.problem !== undefined || one.warnings?.length)
      return done([...state.warnings, ...byHand(seen)].join('\n') || 'Alles lesbar, nichts auffällig.', broken ? 1 : 0)
    }
  },
  zeigen: {
    usage: 'zeigen',
    what: 'der Stand als Text; Exit 1, wenn die Laufdatei eines Fachbereichs fehlt',
    options: { ...CLOCK, json: { key: '', label: 'alles als JSON', type: 'flag' } },
    run(context) {
      const seen = look(context)
      const { state, departments } = seen
      const process = processIn(seen, context.now)
      const out = context.values['json'] ? asJson(state, process) : toText(state, process)
      return done(out, departments.some((one) => one.problem !== undefined) ? 1 : 0)
    }
  },
  bauen: {
    usage: 'bauen <ordner>',
    what: 'schreibt index.html und leitstand.pdf in den Ordner und sagt, was zu veröffentlichen ist',
    options: CLOCK,
    async run(context) {
      const folder = context.words[0]
      if (!folder) throw new Misuse('Es fehlt der Ordner.')
      const seen = look(context)
      const { state } = seen
      const built = await build(state, {
        folder: resolve(context.root, folder),
        browser: context.browser(),
        source: context.source,
        process: processIn(seen, context.now)
      })
      return [built, ...[...state.warnings, ...byHand(seen)].map((one) => `Auffällig: ${one}`)].join('\n')
    }
  }
}

const HEAD = 'Aufruf: npm run leitstand -- <befehl> [--lauf <lauf.json>]'
const SHAPES: Record<NonNullable<Field['type']> | 'text', string> = {
  text: ' <text>',
  number: ' <zahl>',
  list: ' <text> (mehrfach)',
  json: ' <json>',
  merge: ' <json>',
  branch: ' <branch>',
  path: ' <pfad>',
  flag: ''
}
const optionLine = ([name, { label, type, oneOf, example }]: [string, Field]): string => {
  const value = oneOf
    ? ` ${oneOf.map((word) => (word.includes(' ') ? `"${word}"` : word)).join('|')}`
    : SHAPES[type ?? 'text']
  return `  --${name}${value}  ${label}${example ? `, etwa ${example}` : ''}`
}

const EXAMPLE = `Beispiel:
  npm run leitstand -- aendern <<'EOF'
  {
    "kurz": { "schlagzeile": "Die Kasse läuft ohne Netz.", "wo": ["Bestellen geht ohne Netz."], "hakt": [] },
    "frage": [{ "id": "dauer", "text": "Wie lange bleiben Bestellungen?", "empfehlung": "30 Tage" }],
    "meilenstein": [{ "id": "kasse/1", "gebaut": 12 }],
    "geschafft": ["Bestellen ohne Netz ist fertig."],
    "kosten": 120.5
  }
  EOF`

/** Felder je Befehl für `aendern`; wo Einträge eine Kennung haben, gehört `id` dazu. */
const fieldLines = (): string[] =>
  Object.entries(CHANGES).map(([name, { usage, fields }]) => {
    const names = [...(usage.includes('<id>') || name === 'meilenstein' ? ['id'] : []), ...Object.keys(fields)]
    return `  ${name}: ${names.join(', ') || 'Liste von Sätzen'}`
  })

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
    ...(name === 'aendern'
      ? ['Felder:', ...fieldLines(), 'Dazu bei Einträgen mit id: entfernen, zuerst, nach.', EXAMPLE]
      : []),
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

/** Der Zeitpunkt aus `--jetzt`; ohne Zone hinge er am Rechner. */
function clock({ jetzt }: Record<string, unknown>): number | undefined {
  if (jetzt === undefined) return undefined
  const moment = momentOf(jetzt)
  if (moment === undefined) throw new Misuse('--jetzt: erwartet einen Zeitpunkt mit Zone wie 2026-01-05T12:00:00Z.')
  return moment
}

const readStdin = (): string => readFileSync(0, 'utf8')

async function execute(name: string, command: Command, args: string[], root: string, around: Surroundings) {
  const { values, words } = parse(args, command.options ?? {})
  if (values['hilfe']) return help(name)
  const { stdin = readStdin, now = Date.now, browser = findBrowser, source = import.meta.dirname } = around
  return command.run({ root, words, values, stdin, now: clock(values) ?? now(), browser: () => browser(), source })
}

const FILE_PROBLEMS: Record<string, string> = {
  ENOENT: 'gibt es nicht',
  EISDIR: 'ist ein Ordner, keine Datei',
  EEXIST: 'ist eine Datei, kein Ordner',
  ENOTDIR: 'liegt unter einer Datei statt in einem Ordner',
  EACCES: 'darf ich nicht öffnen',
  EPERM: 'darf ich nicht öffnen',
  ENOSPC: 'passt nicht mehr auf die Platte'
}

/** Ein Fehler des Dateisystems als Satz; alles andere bleibt ein Programmfehler. */
function fileProblem(error: unknown, name?: string): string | undefined {
  const { code, path = name } = asObject(error)
  if (typeof code !== 'string' || typeof path !== 'string') return undefined
  return `${path} ${FILE_PROBLEMS[code] ?? `lässt sich nicht lesen oder schreiben (${code})`}.`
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
    const failed = fileProblem(error)
    if (failed) return { out: '', err: failed, exitCode: 1 }
    throw error
  }
}
