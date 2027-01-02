/** Misst den Rechner und liest die Tickets eines Auftrags aus dem Arbeitsordner. Schreibt nichts. */
import { existsSync } from 'node:fs'
import { lstat, readFile, readdir } from 'node:fs/promises'
import { availableParallelism, totalmem } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { isSmallMachine } from '../lib/machine-queue.mjs'
import { whyPackagesDiffer } from '../lib/worktree-modules.mjs'
import { oder, systemLauf, zeilen, type SystemLauf } from '../lib/system-lauf.ts'
import { ticketAus } from '../lieferweg/weg.ts'
import { auftragsTicket, blockerIn, pfadeIn, testfilter, type AuftragsTicket } from './auftrag.ts'
import type { Rechner } from './rechner.ts'

const antwort = async (lauf: SystemLauf, file: string, args: string[]): Promise<string | undefined> =>
  (await oder(lauf(file, args)))?.trim()

/** Gibt es das Programm? `ssh-keygen` kennt keinen Aufruf ohne Fehler, darum zählt nur, ob es startet. */
const startet = (lauf: SystemLauf, file: string, args: string[]): Promise<boolean> =>
  lauf(file, args).then(
    () => true,
    (error: unknown) => (error as { code?: unknown }).code !== 'ENOENT'
  )

async function github(lauf: SystemLauf): Promise<Rechner['github']> {
  const [rest, graphql] = await Promise.all([
    antwort(lauf, 'gh', ['api', 'user', '--jq', '.login']),
    antwort(lauf, 'gh', ['api', 'graphql', '-f', 'query={viewer{login}}'])
  ])
  if (graphql) return 'ja'
  return rest ? 'rest' : 'nein'
}

/** Ein Container begrenzt den Speicher unter dem des Rechners. */
function speicher(): Pick<Rechner, 'speicher' | 'speicherFrei'> {
  const grenze = process.constrainedMemory()
  const gesamt = grenze > 0 ? Math.min(grenze, totalmem()) : totalmem()
  return { speicher: gesamt, speicherFrei: Math.min(gesamt, process.availableMemory()) }
}

/** `^24 || ^26` erlaubt 24 und 26. */
const hauptnummern = (bereich = ''): number[] => (bereich.match(/\d+/g) ?? []).map(Number).filter((zahl) => zahl >= 20)

/** Cloud-Umgebungen legen weitere Fassungen von Node unter `/opt/node<nummer>` ab. */
const nodeNeben = (erlaubt: number[]): string | undefined =>
  erlaubt.map((nummer) => `/opt/node${nummer}/bin`).find((ordner) => existsSync(join(ordner, 'node')))

/**
 * Passen die Pakete in `root` zur Lockdatei? prepare-worktree.mjs verknüpft sie einzeln mit `main`, dann gilt dessen Stand.
 * Eine abgebrochene Installation hat gar keinen, npm schreibt ihn als Letztes.
 */
export async function paketeIn(root: string, main: string): Promise<Rechner['abhaengigkeiten']> {
  const ordner = join(root, 'node_modules')
  if (!existsSync(ordner)) return 'fehlen'
  const namen = (await readdir(ordner)).filter((name) => !/^[.@]/.test(name))
  const erstes = namen[0] && (await lstat(join(ordner, namen[0])))
  const verknuepft = erstes && erstes.isSymbolicLink()
  return whyPackagesDiffer(verknuepft ? main : root, root) ? 'anders' : 'da'
}

/**
 * Überträgt nichts und fragt nur nach dem Recht, darum ohne den Hook `pre-push`: Der prüft, was gepusht wird, und startete
 * hier womöglich alle Tests. Ohne hinterlegten Zugang scheitert der Aufruf sofort, statt danach zu fragen.
 */
const PUSH_PROBE = [
  ...['-c', 'core.askPass=true', '-c', 'credential.interactive=false'],
  ...['push', '--dry-run', '--no-verify', 'origin', 'HEAD:refs/heads/probe/werkbank']
]

export async function messeRechner(lauf: SystemLauf = systemLauf): Promise<Rechner> {
  const [git, sshKeygen, gitDir, gemeinsam, paket, zugang, flach, push] = await Promise.all([
    antwort(lauf, 'git', ['--version']),
    startet(lauf, 'ssh-keygen', ['-?']),
    antwort(lauf, 'git', ['rev-parse', '--absolute-git-dir']),
    antwort(lauf, 'git', ['rev-parse', '--path-format=absolute', '--git-common-dir']),
    readFile('package.json', 'utf8'),
    github(lauf),
    antwort(lauf, 'git', ['rev-parse', '--is-shallow-repository']),
    antwort(lauf, 'git', PUSH_PROBE)
  ])
  const { engines } = JSON.parse(paket) as { engines?: { node?: string } }
  const version = git?.replace(/^git version /, '')
  const nodeErlaubt = hauptnummern(engines?.node)
  const nodeDaneben = nodeNeben(nodeErlaubt)
  return {
    system: process.platform,
    node: process.versions.node,
    nodeErlaubt,
    ...(nodeDaneben !== undefined && { nodeDaneben }),
    ...(version !== undefined && { git: version }),
    sshKeygen,
    root: process.getuid?.() === 0,
    ...speicher(),
    klein: isSmallMachine(),
    kerne: availableParallelism(),
    abhaengigkeiten: await paketeIn('.', gemeinsam === undefined ? '.' : dirname(gemeinsam)),
    electron: existsSync(join('node_modules', 'electron', 'path.txt')),
    hauptordner: gitDir !== undefined && gitDir === gemeinsam,
    flach: flach === 'true',
    schreibrecht: push !== undefined,
    github: zugang
  }
}

type TicketDatei = { pfad: string; text: string } | undefined
export async function ticketDatei(root: string, id: string): Promise<TicketDatei> {
  const [bereich = '', nummer = ''] = id.split('/')
  const ordner = `.scratch/${bereich}/issues`
  const datei = (await readdir(join(root, ordner)).catch(() => [])).find((name) => name.startsWith(`${nummer}-`))
  if (!datei) return undefined
  return { pfad: `${ordner}/${datei}`, text: await readFile(join(root, ordner, datei), 'utf8') }
}

export interface Auftrag {
  tickets: AuftragsTicket[]
  fehlend: string[]
  /** Pfade, die die Tickets nennen oder die dieser Branch schon ändert. */
  pfade: string[]
  /** Unit-Tests zu diesen Pfaden, die es gibt, als Filter für Vitest. */
  tests: string[]
}

/** Gibt es zu dem Filter eine Testdatei? Vitest sucht nach dem Anfang des Pfads. */
async function trifft(root: string, filter: string): Promise<boolean> {
  const dateien = await readdir(join(root, dirname(filter))).catch(() => [])
  return dateien.some((datei) => datei.startsWith(basename(filter)) && datei.includes('.test.'))
}

async function ticketMitBlockern(root: string, id: string, { pfad, text }: { pfad: string; text: string }) {
  const [bereich = ''] = id.split('/')
  const blocker = blockerIn(bereich, text).map(async (name) => {
    const datei = await ticketDatei(root, name)
    return { id: name, ...(datei && { fertig: ticketAus(datei.pfad, datei.text).fertig }) }
  })
  return auftragsTicket(pfad, text, await Promise.all(blocker))
}

export async function leseAuftrag(
  ids: readonly string[],
  basis?: string,
  root = '.',
  lauf: SystemLauf = systemLauf
): Promise<Auftrag> {
  const dateien = await Promise.all(ids.map(async (id) => ({ id, datei: await ticketDatei(root, id) })))
  const gefunden = dateien.flatMap(({ id, datei }) => (datei ? [{ id, datei }] : []))
  const diff = basis ? await antwort(lauf, 'git', ['diff', '--name-only', `${basis}...HEAD`]) : ''
  const genannt = gefunden.flatMap(({ datei }) => pfadeIn(datei.text))
  const pfade = [...new Set([...genannt, ...zeilen(diff ?? '')])].toSorted((a, b) => a.localeCompare(b))
  const filter = testfilter(pfade)
  const da = await Promise.all(filter.map((eintrag) => trifft(root, eintrag)))
  return {
    tickets: await Promise.all(gefunden.map(({ id, datei }) => ticketMitBlockern(root, id, datei))),
    fehlend: dateien.filter(({ datei }) => !datei).map(({ id }) => id),
    pfade,
    tests: filter.filter((_, i) => da[i])
  }
}
