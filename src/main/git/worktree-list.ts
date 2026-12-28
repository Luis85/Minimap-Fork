/**
 * Ein Blick auf die Worktrees eines Repos mit `git worktree list`: für den
 * Beobachter (`worktree-watch.ts`), das Anlegen (`new-worktree.ts`) und das
 * Aufräumen (`worktree-cleanup.ts`); dazu der Zustand eines Worktrees aus
 * `git status` darin und `git rev-list --count`, für beide derselbe.
 */
import { parseCheckoutStatus, statusPaths } from '../../shared/git/checkout-status'
import { gitAvailability, gitSilent } from '../../shared/git/git-availability'
import {
  commitCountOf,
  committedPathsOf,
  parseWorktreeList,
  type WorktreeEntry
} from '../../shared/git/worktree-output'
import { everyWorktreeListed } from '../../shared/git/worktree-completeness'
import { linkedWorktrees, worktreeState, type WorktreeState } from '../../shared/git/worktrees'
import { sameContentOf, squashPathsOf } from '../../shared/git/worktree-squash'
import type { PathPlatform } from '../../shared/path-containment'
import { pathRulesFor } from '../platform'
import type { GitCli } from '../ports/git-cli'
import type { WorktreeFiles } from '../ports/git-files'
import type { StatusMemory, WorktreeStatus } from './worktree-status'
import type { WorktreeMemory } from './worktree-memory'

/** Ein Blick, der nichts zeigt: Der Ordner ist nicht der Hauptordner des Repos. */
export const NOT_MAIN = 'not-main'

/**
 * Taugt `git` für Worktrees in diesem Ordner? Fehlt der Ordner, startet kein `git`. `undefined`: Es antwortete gerade
 * nicht.
 */
export async function worktreesAvailable(
  environmentPath: string,
  { cli, files }: { cli: Pick<GitCli, 'version' | 'head'>; files: Pick<WorktreeFiles, 'kind'> }
): Promise<boolean | undefined> {
  if ((await files.kind(environmentPath)) !== 'directory') return false
  const [version, head] = await Promise.all([cli.version(), cli.head(environmentPath)])
  return gitSilent(version, head) ? undefined : gitAvailability(version, head) === 'present'
}

/** Was ein Blick auf die Liste braucht. */
interface ListSources {
  cli: Pick<GitCli, 'listWorktrees'>
  files: WorktreeFiles
  platform: PathPlatform
}

/**
 * Ein Blick: der Hauptordner und seine verknüpften Worktrees. `complete` sagt,
 * ob Git dabei jeden Worktree nannte (worktree-management/36); erst die Frage
 * liest dafür Dateien. Wer aus dem Fehlen in der Liste etwas ändert, muss sie
 * stellen, wer nur anzeigt, nicht. `undefined`: Git sagte gerade nichts Lesbares. Verglichen werden die echten Pfade beider
 * Seiten, so zählt ein Fenster über eine Verknüpfung als derselbe Ordner.
 */
export async function listOf(environmentPath: string, { cli, files, platform }: ListSources) {
  const run = await cli.listWorktrees(environmentPath)
  if ('reason' in run || run.exitCode !== 0) return undefined
  const entries = parseWorktreeList(run.stdout)
  if (!entries) return undefined
  const [main, ...rest] = entries
  const real = async (path: string) => (await files.realPath(path)) ?? path
  const [mainPath, environment] = await Promise.all([main && real(main.path), real(environmentPath)])
  const resolved = main && mainPath !== undefined ? [{ ...main, path: mainPath }, ...rest] : entries
  const linked = linkedWorktrees(resolved, environment, platform)
  const complete = () => everyWorktreeListed(entries, files, pathRulesFor(platform), platform)
  return linked ? { main, linked, complete } : NOT_MAIN
}

/** Ein frischer Blick, der nur gilt, wenn Git jeden Worktree nannte: vor allem, was aus dem Fehlen in der Liste folgt. */
export async function completeListOf(environmentPath: string, sources: ListSources) {
  const list = await listOf(environmentPath, sources)
  return typeof list === 'object' && (await list.complete()) ? list : undefined
}

/**
 * Was `git status` im Worktree nennt: die Zahl der Einträge (Änderungen und
 * Konflikte, auch neue Dateien) und ihre Pfade relativ zum Worktree.
 * `null` bei einem Fehler, nie „keine“.
 */
async function statusIn(folder: string, cli: GitCli, purpose?: 'removal'): Promise<WorktreeStatus> {
  const run = await cli.status(folder, purpose)
  if ('reason' in run || run.exitCode !== 0) return null
  const counts = parseCheckoutStatus(run.stdout)
  const paths = statusPaths(run.stdout)
  return counts && paths ? { changes: counts.changes + counts.conflicts, paths } : null
}

/**
 * Die Zahl der Commits voraus, gemerkt je Worktree für ein Paar aus seinem und
 * dem Commit der Basis; dazu, ob sein Inhalt in der Basis steckt (`squash`,
 * worktree-management/17), und die Commits der Basis, die ihm fehlen (`behind`,
 * worktree-management/24), je sobald einmal danach gefragt.
 */
export type AheadCache = Map<string, { key: string; ahead: number; squash?: boolean; behind?: number }>

/**
 * Commits des Branches, die der Basis fehlen; `no-base` ohne Branch oder Basis,
 * `null` bei einem Fehler. Hat sich weder sein Commit noch der der Basis bewegt
 * (beide aus der Liste), gilt die letzte Zahl; ein Fehler wird nie gemerkt.
 */
async function aheadOf(
  environmentPath: string,
  entry: WorktreeEntry,
  base: { name: string | null; head: string | null },
  cli: GitCli,
  cache: AheadCache
): Promise<number | 'no-base' | null> {
  if (!entry.branch || !base.name) return 'no-base'
  const key = `${entry.branch}:${entry.head}:${base.name}:${base.head}`
  const known = cache.get(entry.path)
  if (known?.key === key && base.head) return known.ahead
  const ahead = commitCountOf(await cli.countCommits(environmentPath, base.name, entry.branch))
  if (ahead === undefined) {
    cache.delete(entry.path)
    return null
  }
  cache.set(entry.path, { key, ahead })
  return ahead
}

/**
 * Die Commits der Basen für einen Blick, je Basis höchstens einmal gefragt (remote-control/350): So gilt die gemerkte
 * Zahl auch gegen `origin/main` oder einen festen Commit. `null`: Git nannte keinen.
 */
export function baseTips(environmentPath: string, cli: Pick<GitCli, 'remoteTip' | 'workflowTip'>) {
  const known = new Map<string, Promise<string | null>>()
  const read = async (base: string): Promise<string | null> => {
    if (/^[0-9a-f]{40,64}$/.test(base)) return base
    const run = await (base.startsWith('origin/')
      ? cli.remoteTip(environmentPath, 'origin', base.slice('origin/'.length))
      : cli.workflowTip(environmentPath, base))
    return 'reason' in run || run.exitCode !== 0 ? null : run.stdout.trim() || null
  }
  return (base: string): Promise<string | null> => {
    const asked = known.get(base) ?? read(base)
    known.set(base, asked)
    return asked
  }
}

/** Frischer Squash-Vergleich für den Zustand und vor jedem Löschen des Branches (Q37). */
export async function matchesSquash(
  environmentPath: string,
  base: string,
  branch: string,
  cli: Pick<GitCli, 'committedPaths' | 'sameContent'>
): Promise<boolean | undefined> {
  const paths = committedPathsOf(await cli.committedPaths(environmentPath, base, branch, '.'))
  if (paths === undefined) return undefined
  const compared = squashPathsOf(paths)
  return compared === undefined ? false : sameContentOf(await cli.sameContent(environmentPath, base, branch, compared))
}

/**
 * Steckt der Inhalt des Branches in der Basis (Squash-Merge, Q37)? Gefragt nur
 * nach `aheadOf` mit Commits voraus; gemerkt im selben Eintrag wie die Zahl,
 * also nur neu, wenn sich sein Commit oder der der Basis bewegt hat. Erst die
 * Pfade, die der Branch seit der Abzweigung geändert hat (`committedPaths` über
 * alles), dann ob sie in der Basis genauso stehen (`sameContent`). Sagt Git
 * nichts Lesbares, nichts, und nichts wird gemerkt.
 */
async function squashOf(
  environmentPath: string,
  entry: WorktreeEntry,
  base: string,
  cli: GitCli,
  cache: AheadCache
): Promise<boolean | undefined> {
  const known = cache.get(entry.path)
  if (!entry.branch || !known) return undefined
  if (known.squash !== undefined) return known.squash
  const squash = await matchesSquash(environmentPath, base, entry.branch, cli)
  if (squash !== undefined) cache.set(entry.path, { ...known, squash })
  return squash
}

/** Zustände, bei denen „n Commits zurück“ zählt; zusammengeführt ist die Basis immer neuer. */
const BEHIND_COUNTED: readonly WorktreeState['kind'][] = ['clean', 'dirty', 'ahead']

/**
 * Commits der Basis, die dem Branch fehlen (`rev-list --count <branch>..<basis>`,
 * worktree-management/24): Die Basis ist seit der Abzweigung weitergelaufen.
 * Nur für den Beobachter und nur nach `stateOf` bei „sauber“, „offene
 * Änderungen“ und „n Commits voraus“; gemerkt im selben Eintrag wie die Zahl
 * voraus, also nur neu, wenn sich sein Commit oder der der Basis bewegt hat.
 * Ohne Branch, Basis oder gemerkte Zahl voraus und wenn Git nichts Lesbares
 * sagt: nichts, und nichts wird gemerkt.
 */
export async function behindOf(
  entry: WorktreeEntry,
  base: string | null,
  state: WorktreeState | null,
  { environmentPath, cli, cache }: Pick<StateInputs, 'environmentPath' | 'cli' | 'cache'>
): Promise<number | undefined> {
  const known = cache.get(entry.path)
  if (!entry.branch || !base || !known || !state || !BEHIND_COUNTED.includes(state.kind)) return undefined
  if (known.behind !== undefined) return known.behind
  const behind = commitCountOf(await cli.countCommits(environmentPath, entry.branch, base))
  if (behind !== undefined) cache.set(entry.path, { ...known, behind })
  return behind
}

/** Die committeten Pfade, gemerkt je Worktree für seinen Commit, die Basis und den Ordner. */
export type CommittedCache = Map<string, { key: string; paths: string[] }>

/**
 * Die Pfade unter `folder`, die auf dem Branch des Worktrees seit der
 * Abzweigung von `base` committet sind (worktree-management/12). Git läuft nur,
 * wenn sich sein Commit, die Basis oder der Ordner geändert hat; sagt es nichts
 * Lesbares, gilt der letzte Stand (ohne einen: keine), und nichts wird gemerkt.
 */
export async function committedIn(
  environmentPath: string,
  entry: WorktreeEntry,
  { base, folder }: { base: string | null; folder: string },
  cli: Pick<GitCli, 'committedPaths'>,
  cache: CommittedCache
): Promise<string[]> {
  if (!entry.branch || !base) return []
  const key = `${entry.branch}:${entry.head}:${base}:${folder}`
  const known = cache.get(entry.path)
  if (known?.key === key) return known.paths
  const paths = committedPathsOf(await cli.committedPaths(environmentPath, base, entry.branch, folder))
  if (paths === undefined) return known?.paths ?? []
  cache.set(entry.path, { key, paths })
  return paths
}

/**
 * Was der Zustand eines Worktrees braucht: die Umgebung, der Hauptordner und
 * was schon bekannt ist. Das Aufräumen gibt einen leeren `cache`: Es zählt frisch.
 */
export interface StateInputs {
  purpose?: 'removal'
  environmentPath: string
  main: WorktreeEntry | undefined
  cli: GitCli
  memory: Pick<WorktreeMemory, 'recall' | 'rememberCommits'>
  cache: AheadCache
  /** Der Commit einer Basis, die nicht der Branch des Hauptordners ist (`baseTips`); ohne Angabe unbekannt, dann zählt jeder Blick neu. */
  tipOf?: (base: string) => Promise<string | null>
  /** Der Beobachter fragt nur bei einem Anlass; ohne Angabe immer frisch. */
  statuses?: Pick<StatusMemory, 'of'>
}

/**
 * Der Zustand eines Worktrees und die Pfade, die `git status` darin nennt
 * (`null`: Git sagte nichts Lesbares). „Hatte Commits“ merkt sich das
 * Gedächtnis. Für den Beobachter wie für das Aufräumen derselbe Weg.
 */
export async function stateOf(
  entry: WorktreeEntry,
  folder: boolean,
  base: string | null,
  { environmentPath, main, cli, memory, cache, purpose, statuses, tipOf }: StateInputs
): Promise<{ state: WorktreeState | null; changed: string[] | null }> {
  if (!folder) return { state: { kind: 'missing' }, changed: null }
  const head = base === main?.branch ? (main?.head ?? null) : base && tipOf ? await tipOf(base) : null
  // Unabhängig voneinander: `status` im Worktree, `rev-list` im Hauptordner.
  const ask = () => statusIn(entry.path, cli, purpose)
  const [status, ahead] = await Promise.all([
    statuses ? statuses.of(entry, ask) : ask(),
    aheadOf(environmentPath, entry, { name: base, head }, cli, cache)
  ])
  const gained = typeof ahead === 'number' && ahead > 0
  if (gained && entry.branch) memory.rememberCommits(environmentPath, entry.path, entry.branch)
  const hadCommits = memory.recall(environmentPath, entry.path, entry.branch).hadCommits
  // Nach einem Squash-Merge bleibt der Branch voraus; nur dann, und nur ohne offene Änderungen, fragen.
  const squash =
    gained && base && status?.changes === 0 ? await squashOf(environmentPath, entry, base, cli, cache) : undefined
  return {
    state: worktreeState({ folder, changes: status?.changes ?? null, ahead, hadCommits, squash }),
    changed: status?.paths ?? null
  }
}

export async function linkedFolders(root: string, sources: Parameters<typeof listOf>[1]) {
  const list = await listOf(root, sources)
  return typeof list === 'object' ? list.linked.map((item) => item.path) : []
}

/**
 * Jeder Worktree der Umgebung (worktree-management/36). `undefined`: Git nannte vielleicht nicht jeden, oder die Liste
 * ließ sich nicht lesen; dann heißt Fehlen nicht „keiner“. Leer, wenn Git dort sicher nicht taugt, etwa ohne Repository.
 */
export async function everyLinkedFolder(
  root: string,
  sources: ListSources & Parameters<typeof worktreesAvailable>[1]
): Promise<string[] | undefined> {
  const list = await listOf(root, sources)
  if (list === undefined) return (await worktreesAvailable(root, sources)) === false ? [] : undefined
  if (list === NOT_MAIN) return []
  return (await list.complete()) ? list.linked.map((item) => item.path) : undefined
}
