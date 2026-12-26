/** Die Befehle von `npm run factory`: lesen die Argumente, rufen die Prüfung und wählen den Exit-Code. */
import { parseArgs, type ParseArgsConfig } from 'node:util'
import { Refusal } from '../leitstand/dateien.ts'
import { type Gh, ghAt, repositoriesOf } from './ci.ts'
import { type Git, gitAt, GitProblem } from './git.ts'
import { deliver, deliveryText } from './liefern.ts'
import { checkCut, cutText } from './schnitt.ts'

interface Result {
  out: string
  err: string
  exitCode: 0 | 1 | 2
}

/** Was von außen kommt und Tests ersetzen. */
interface Surroundings {
  gh?: Gh
  now?: () => number
  /** Fortschritt während der Prüfungen; er geht nach stderr, damit `--json` rein bleibt. */
  tell?: (line: string) => void
}

const HELP = `Aufruf: npm run factory -- <befehl>
  liefern <branch> --basis <ref> [--json] [--lauf <lauf.json>]
      prüft den ausgecheckten, committeten Branch vor der Übergabe und gibt den Lieferzettel aus
  schnitt <commit> --basis <main> [--laufdateien] [--lauf <lauf.json>] [--ci <besitzer/name>] [--json]
      prüft, ob der Commit freigegeben werden darf; bestehen kann er nur mit --laufdateien
      --ci: nur in diesem GitHub-Repository der Remotes laufen die Prüfungen
Keiner der Befehle pusht, mergt oder schreibt. Exit 0 bestanden, 1 nicht bestanden oder nicht vollständig geprüft, 2 falscher Aufruf.
Mehr: docs/howto/factory-befehle.md`

/** Ein falscher Aufruf, anders als ein Befund. */
class Misuse extends Error {}

interface Call {
  root: string
  git: Git
  /** Branch oder Commit. */
  subject: string
  basis: string
  lauf?: string | undefined
  laufdateien: boolean
  /** Das GitHub-Repository, in dem allein die Prüfungen laufen. */
  ci?: string | undefined
  gh: Gh
  now: number
  tell: (line: string) => void
}

/** Ergebnis fürs JSON, sein Text und ob es ein Ja ist. */
interface Answer {
  value: unknown
  text: string
  ok: boolean
}

type Command = (call: Call) => Promise<Answer>

/** Das genannte Repository, wie das Remote es schreibt; GitHub unterscheidet Groß- und Kleinschreibung nicht. */
function benchOf(git: Git, name: string | undefined): string | undefined {
  if (name === undefined) return undefined
  const known = repositoriesOf(git)
  const bench = known.find((one) => one.toLowerCase() === name.toLowerCase())
  if (bench) return bench
  throw new Misuse(`--ci: „${name}“ ist kein GitHub-Repository unter den Remotes (${known.join(', ') || 'keines'}).`)
}

const COMMANDS: Readonly<Record<string, Command>> = {
  async liefern({ root, git, subject, basis, lauf, now, tell }) {
    // npm setzt `npm_execpath` auf sein eigenes Skript; damit startet jeder Schritt dieselbe npm-Fassung.
    const npmCli = process.env['npm_execpath']
    if (!npmCli) throw new Misuse('Über „npm run factory“ starten: npm_execpath fehlt.')
    const delivery = await deliver({ root, git, branch: subject, basis, run: lauf, npmCli, now, tell })
    return { value: delivery, text: deliveryText(delivery), ok: delivery.result === 'grün' }
  },
  async schnitt({ root, git, gh, subject, basis, lauf, laufdateien, ci, now }) {
    const runFiles = laufdateien || lauf !== undefined
    const bench = benchOf(git, ci)
    const cut = await checkCut({ root, git, gh, commit: subject, basis, runFiles, run: lauf, bench, now })
    return { value: cut, text: cutText(cut), ok: cut.result === 'bestanden' }
  }
}

const OPTIONS = {
  basis: { type: 'string' },
  lauf: { type: 'string' },
  laufdateien: { type: 'boolean' },
  ci: { type: 'string' },
  json: { type: 'boolean' }
} as const satisfies ParseArgsConfig['options']

function parse(args: string[]) {
  try {
    const { values, positionals } = parseArgs({ args, options: OPTIONS, allowPositionals: true })
    const [subject, ...more] = positionals
    if (!subject) throw new Misuse('Es fehlt, was geprüft werden soll.')
    if (more.length) throw new Misuse(`Zu viel angegeben: ${more.join(' ')}`)
    if (!values.basis) throw new Misuse('Es fehlt --basis <ref>.')
    return { ...values, subject, basis: values.basis }
  } catch (error) {
    if (error instanceof Misuse) throw error
    throw new Misuse(error instanceof Error ? error.message : 'Das verstehe ich nicht.')
  }
}

async function execute(command: Command, args: string[], folder: string, around: Surroundings): Promise<Result> {
  const { json, subject, basis, lauf, laufdateien = false, ci } = parse(args)
  const root = gitAt(folder).run(['rev-parse', '--show-toplevel']).stdout.trim()
  if (!root) throw new Refusal('Hier ist kein Git-Repository.')
  // Ohne die älteren Commits hält Git Enthaltenes für fehlend und findet alte Stände fremder Branches nicht.
  if (gitAt(root).text('rev-parse', '--is-shallow-repository').trim() === 'true')
    throw new Refusal('Diesem Klon fehlt die ältere Geschichte. Erst git fetch --unshallow, dann noch einmal.')
  const { gh = ghAt(root), now = Date.now, tell = (line) => console.error(line) } = around
  const { value, text, ok } = await command({
    ...{ root, git: gitAt(root), subject, basis, lauf, laufdateien, ci },
    ...{ gh, now: now(), tell }
  })
  return { out: json ? JSON.stringify(value, null, 2) : text, err: '', exitCode: ok ? 0 : 1 }
}

export async function factory(args: string[], folder: string, around: Surroundings = {}): Promise<Result> {
  const [name = 'hilfe', ...rest] = args
  if (['hilfe', '--hilfe', '--help'].includes(name)) return { out: HELP, err: '', exitCode: 0 }
  const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : undefined
  try {
    if (!command) throw new Misuse(`„${name}“ gibt es nicht.`)
    return await execute(command, rest, folder, around)
  } catch (error) {
    if (error instanceof Misuse) return { out: '', err: `${error.message}\n\n${HELP}`, exitCode: 2 }
    if (error instanceof Refusal || error instanceof GitProblem) return { out: '', err: error.message, exitCode: 1 }
    throw error
  }
}
