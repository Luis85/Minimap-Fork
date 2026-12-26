/** Liest die Fakten des Lagebilds nebeneinander aus Git, GitHub und den Kanälen. Schreibt nichts. */
import { execFile } from 'node:child_process'
import { readFile, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { kanalAus, neuesteJeKanal } from './kanal.ts'
import type { Fakten, Kanal, Lauf, Meldung, Pr } from './lage.ts'

const run = promisify(execFile)
const ZEIT_MS = 45_000

async function ausgabe(root: string, file: string, args: string[]): Promise<string> {
  const { stdout } = await run(file, args, { cwd: root, timeout: ZEIT_MS, maxBuffer: 32 * 1024 * 1024 })
  return stdout
}
/** Eine Quelle, die scheitert, fehlt im Ergebnis; die übrigen gelten weiter. */
const oder = <T>(lesen: Promise<T>): Promise<T | undefined> => lesen.catch(() => undefined)

interface RohPr {
  number: number
  title: string
  headRefName: string
  baseRefName: string
  updatedAt: string
  labels: { name: string }[]
  statusCheckRollup: { name?: string; context?: string; conclusion?: string; state?: string }[] | null
}
export const prAus = (roh: RohPr): Pr => ({
  nummer: roh.number,
  titel: roh.title,
  zweig: roh.headRefName,
  basis: roh.baseRefName,
  stufe: roh.labels.find(({ name }) => name.startsWith('stage:'))?.name.slice(6) ?? 'ohne Stufe',
  rot: (roh.statusCheckRollup ?? []).flatMap(({ name, context, conclusion, state }) =>
    conclusion === 'FAILURE' || state === 'FAILURE' ? [name ?? context ?? 'unbenannt'] : []
  ),
  geaendert: roh.updatedAt
})

interface RohLauf {
  headBranch: string
  headSha: string
  event: string
  status: string
  conclusion: string
  createdAt: string
  updatedAt: string
}
const ergebnisAus = ({ status, conclusion }: RohLauf): Lauf['ergebnis'] => {
  if (status !== 'completed') return 'offen'
  if (conclusion === 'success') return 'gruen'
  return conclusion === 'failure' || conclusion === 'timed_out' ? 'rot' : 'sonst'
}
export const laufAus = (roh: RohLauf): Lauf => ({
  zweig: roh.headBranch,
  ereignis: roh.event,
  ergebnis: ergebnisAus(roh),
  commit: roh.headSha,
  beginn: roh.createdAt,
  ende: roh.updatedAt
})

async function gh<T>(root: string, args: string[]): Promise<T> {
  return JSON.parse(await ausgabe(root, 'gh', args)) as T
}

async function kanaeleAus(root: string): Promise<Kanal[]> {
  const liste = await ausgabe(root, 'git', ['worktree', 'list', '--porcelain'])
  const worktrees = liste.split('\n').flatMap((zeile) => (zeile.startsWith('worktree ') ? [zeile.slice(9)] : []))
  const gefunden = await Promise.all(
    worktrees.map(async (worktree) => {
      const scratch = join(worktree, '.scratch')
      const bereiche = await readdir(scratch).catch(() => [])
      const jeBereich = await Promise.all(
        bereiche.map(async (bereich) => {
          const ordner = join(scratch, bereich, 'koordination')
          const dateien = (await readdir(ordner).catch(() => [])).filter((datei) => datei.endsWith('.md'))
          return Promise.all(
            dateien.map(async (datei) => {
              const pfad = join(ordner, datei)
              const [text, { mtime }] = await Promise.all([readFile(pfad, 'utf8'), stat(pfad)])
              return kanalAus(bereich, datei.slice(0, -3), text, mtime.toISOString())
            })
          )
        })
      )
      return jeBereich.flat()
    })
  )
  return neuesteJeKanal(gefunden.flat())
}

/** Nur Linux nennt den verfügbaren Speicher verlässlich; anderswo fehlt die Angabe. */
async function speicher(): Promise<number> {
  const kb = /^MemAvailable: +(\d+) kB$/m.exec(await readFile('/proc/meminfo', 'utf8'))?.[1]
  if (!kb) throw new Error('MemAvailable fehlt')
  return Math.round(Number(kb) / 1024)
}

export async function leseFakten(root: string, jetzt: Date): Promise<Fakten> {
  const [prs, laeufe, mainLaeufe, nachtlauf, merges, kanaele, ueberblick, speicherFreiMb] = await Promise.all([
    oder(
      gh<RohPr[]>(root, [
        ...['pr', 'list', '--state', 'open', '--limit', '200'],
        ...['--json', 'number,title,headRefName,baseRefName,updatedAt,labels,statusCheckRollup']
      ])
    ),
    oder(gh<RohLauf[]>(root, laeufeVon(['--limit', '100']))),
    oder(gh<RohLauf[]>(root, laeufeVon(['--branch', 'main', '--event', 'push', '--limit', '3']))),
    oder(
      gh<{ number: number; title: string; createdAt: string }[]>(root, [
        ...['issue', 'list', '--label', 'nachtlauf', '--state', 'open', '--limit', '200'],
        ...['--json', 'number,title,createdAt']
      ])
    ),
    oder(
      gh<{ mergedAt: string }[]>(root, [
        ...['pr', 'list', '--state', 'merged', '--base', 'main', '--limit', '20', '--json', 'mergedAt']
      ])
    ),
    oder(kanaeleAus(root)),
    oder(ausgabe(root, process.execPath, ['scripts/dev/ueberblick.mjs', 'kurz'])),
    oder(speicher())
  ])
  const letzterMerge = merges?.map(({ mergedAt }) => mergedAt).toSorted((a, b) => b.localeCompare(a))[0]
  // Die Läufe von main stehen womöglich nicht unter den letzten hundert; doppelte zählen einmal.
  const alle = laeufe && [
    ...laeufe,
    ...(mainLaeufe ?? []).filter(
      (lauf) => !laeufe.some((l) => l.headSha === lauf.headSha && l.createdAt === lauf.createdAt)
    )
  ]
  return {
    jetzt: jetzt.toISOString(),
    ...(prs && { prs: prs.map(prAus) }),
    ...(alle && { laeufe: alle.map(laufAus) }),
    ...(nachtlauf && {
      nachtlauf: nachtlauf.map((m): Meldung => ({ nummer: m.number, titel: m.title, seit: m.createdAt }))
    }),
    ...(letzterMerge && { letzterMerge }),
    ...(kanaele && { kanaele }),
    ...(ueberblick?.trim() && { ueberblick: ueberblick.trim() }),
    ...(speicherFreiMb !== undefined && { speicherFreiMb })
  }
}

const laeufeVon = (args: string[]): string[] => [
  ...['run', 'list', '--workflow', 'checks.yml', ...args],
  ...['--json', 'headBranch,headSha,event,status,conclusion,createdAt,updatedAt']
]
