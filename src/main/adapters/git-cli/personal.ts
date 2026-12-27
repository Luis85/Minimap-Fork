import { lstat, realpath } from 'node:fs/promises'
import { userInfo } from 'node:os'
import { dirname, join } from 'node:path'
import { gitFolder } from '../../../shared/git/worktrees'
import { parseWorktreeList, type WorktreeEntry } from '../../../shared/git/worktree-output'
import type { AbsolutePath } from '../../../shared/brands'
import type { PersonalTarget, PrResult } from '../../../shared/pull-requests'
import type { PersonalGit } from '../../ports/personal-git'
import type { HostPlatform } from '../../ports/host-platform'
import { git } from './publish-access'
import { oid, type GitCall } from './publish-status'
import { checkRecords } from './personal-records'

const failure = { reason: 'unavailable' } as const
const conflict = { reason: 'conflict' } as const
const unsafe = { reason: 'unsafe-config' } as const
const localObjects =
  (run: GitCall): GitCall =>
  (cwd, args) =>
    run(cwd, ['--no-lazy-fetch', ...args])

async function hash(run: GitCall, folder: string, ref: string) {
  const result = (await run(folder, ['rev-parse', '--verify', ref + '^{commit}']))?.trim()
  return result && oid.test(result) ? result : undefined
}

/** Was beim Auschecken Programme des Projekts startet oder den Ordner verlegt. */
const UNSAFE_KEY = /^(?:filter\.|merge\..*\.driver|submodule\.recurse|core\.worktree)/i
/** Die Konfiguration des Nutzers und des Rechners; nur `local` und `worktree` kommen vom Projekt. */
const OWN_SCOPES = ['system', 'global', 'command']

/**
 * Die persönliche Kopie führt nie projektspezifische Filter, Hooks oder Untermodulaktionen aus. Mit `--show-scope`
 * statt `--local`: Das ließe die Konfiguration je Worktree (`extensions.worktreeConfig`) aus (native-pull-requests/26).
 *
 * `undefined`: nichts dagegen. Eine Liste, die sich nicht lesen lässt, lehnt mit `unavailable` ab.
 */
async function configRefusal(run: GitCall, root: string) {
  const config = await run(root, ['config', '--includes', '--show-scope', '--null', '--name-only', '--list'])
  // Paare aus Herkunft und Name, jedes mit `\0` beendet; alles andere ist nicht geprüft.
  const parts = config?.split('\0')
  if (!parts || parts.pop() !== '' || parts.length % 2 !== 0) return failure
  const rows = parts.flatMap((scope, index) => (index % 2 === 0 ? [{ scope, name: parts[index + 1]! }] : []))
  const project = rows.filter(({ scope }) => !OWN_SCOPES.includes(scope))
  if (project.some(({ scope }) => scope !== 'local' && scope !== 'worktree')) return failure
  return project.some(({ name }) => UNSAFE_KEY.test(name)) ? unsafe : undefined
}

async function linked(run: GitCall, root: AbsolutePath, branch: string): Promise<PrResult<AbsolutePath> | undefined> {
  const raw = await run(root, ['worktree', 'list', '--porcelain'])
  const rows = raw && parseWorktreeList(raw)
  if (!rows || !rows[0]) return failure
  return fromWorktrees(run, root, branch, rows)
}
async function fromWorktrees(run: GitCall, root: AbsolutePath, branch: string, rows: WorktreeEntry[]) {
  if (rows[0]!.bare || (await realpath(rows[0]!.path)) !== (await realpath(root))) return conflict
  const hit = rows.filter((r) => r.branch === branch)
  if (hit.length === 0) return
  const row = hit[0]!
  if (hit.length !== 1 || row === rows[0] || row.prunable) return conflict
  return resolveLinked(run, root, branch, row.path)
}
async function resolveLinked(
  run: GitCall,
  root: AbsolutePath,
  branch: string,
  folder: string
): Promise<PrResult<AbsolutePath>> {
  const path = await realpath(folder)
  const common = async (cwd: string) => {
    const raw = (await run(cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir']))?.trim()
    return raw ? realpath(raw) : undefined
  }
  const origin = await common(root)
  if (!origin || origin !== (await common(path))) return conflict
  if ((await run(path, ['symbolic-ref', 'HEAD']))?.trim() !== 'refs/heads/' + branch) return conflict
  return { value: gitFolder(path) }
}

async function absent(path: string) {
  try {
    await lstat(path)
    return false
  } catch (error) {
    return error instanceof Error && 'code' in error && error.code === 'ENOENT'
  }
}

// Nur ein nachweislich Git-freier Ordner darf ohne persönlichen Arbeitsstand geöffnet werden.
async function withoutRepository(root: AbsolutePath) {
  let folder = await realpath(root)
  if (!(await lstat(folder)).isDirectory()) return false
  for (;;) {
    if (!(await absent(join(folder, '.git')))) return false
    const parent = dirname(folder)
    if (parent === folder) return true
    folder = parent
  }
}

type Checkout = Parameters<PersonalGit['checkout']>
/** Was gegen die Arbeitskopie spricht, bevor sich etwas ändert: die Konfiguration, dann `permitted`. */
async function refusalBefore(run: GitCall, root: AbsolutePath, permitted: Checkout[2]) {
  const refusal = (await configRefusal(run, root)) ?? (await permitted?.())
  return refusal && 'reason' in refusal ? refusal : undefined
}

async function checkout(run: GitCall, readTip: ReadTip, ...input: Checkout): Promise<PrResult<AbsolutePath>> {
  const [root, user, permitted] = input
  if (!/^[a-zA-Z0-9_][a-zA-Z0-9_-]{0,80}$/.test(user)) return { reason: 'invalid' }
  const inside = (await run(root, ['rev-parse', '--is-inside-work-tree']))?.trim()
  if (inside === undefined && (await withoutRepository(root))) return { reason: 'unsupported' }
  if (inside !== 'true') return failure
  const main = await hash(localObjects(run), root, 'refs/heads/main')
  if (!main) return { reason: 'missing' }
  const refusal = await refusalBefore(run, root, permitted)
  if (refusal) return refusal
  const branch = 'workspaces/' + user
  const existing = await linked(run, root, branch)
  if (existing) return existing
  if (input[3]?.existingOnly) return { reason: 'missing' }
  return add(run, readTip, main, ...input)
}

type ReadTip = (root: string, branch: string) => Promise<string | null | undefined>

/** Nur Exit 2 belegt den fehlenden Ref. Eine Auflistung kann unlesbare Ref-Ordner still übergehen. */
async function personalTip(platform: Pick<HostPlatform, 'runGit'>, run: GitCall, root: string, branch: string) {
  const ref = 'refs/heads/' + branch
  const found = await platform.runGit(['--no-lazy-fetch', 'show-ref', '--exists', ref], { cwd: root, timeoutMs: 10000 })
  if ('reason' in found) return
  if (found.exitCode === 2) return null
  if (found.exitCode !== 0) return
  return hash(localObjects(run), root, ref)
}

async function add(
  run: GitCall,
  readTip: ReadTip,
  main: string,
  ...[root, user, permitted, options]: Checkout
): Promise<PrResult<AbsolutePath>> {
  const branch = 'workspaces/' + user
  const parent = root + '.worktrees'
  const path = join(parent, 'workspace-' + user)
  if (!(await absent(parent)) && (await realpath(parent)) !== parent) return conflict
  if (!(await absent(path)) || dirname(path) !== parent) return conflict
  const tip = await readTip(root, branch)
  if (tip === undefined) return failure
  if (options?.checkRecord) {
    const checked = await checkRecords(run, root, tip ?? main, options.checkRecord)
    if ('reason' in checked) return checked
  }
  const allowed = await permitted?.()
  if (allowed && 'reason' in allowed) return allowed
  const current = await readTip(root, branch)
  if (current === undefined) return failure
  if (tip !== current || (!tip && (await hash(localObjects(run), root, 'refs/heads/main')) !== main)) return conflict
  if (options?.current && !(await options.current())) return { reason: 'stale' }
  const args = tip ? [path, branch] : ['--no-track', '-b', branch, path, main]
  const result = await run(root, ['-c', 'submodule.recurse=false', 'worktree', 'add', '--lock', ...args])
  if (result === undefined) return failure
  return (await linked(run, root, branch)) ?? failure
}

async function clean(run: GitCall, folder: string, draft?: string) {
  const status = await run(folder, [
    'status',
    '--porcelain=v1',
    '--untracked-files=all',
    '--ignore-submodules=none',
    '-z'
  ])
  return status === '' || (draft !== undefined && status === '?? .minimap/pull-requests/' + draft + '.md\0')
}

type Outcome = PrResult<PersonalTarget['sync']>
async function compare(run: GitCall, folder: string, main: string, head: string): Promise<Outcome | undefined> {
  if (head === main) return { value: 'current' }
  const common = (await run(folder, ['merge-base', main, head]))?.trim()
  if (!common) return conflict
  if (common === head) return
  return { value: common === main ? 'ahead' : 'diverged' }
}

async function advance(
  run: GitCall,
  folder: AbsolutePath,
  branch: string,
  draft: string | undefined,
  permitted: () => boolean
): Promise<Outcome> {
  const refusal = await configRefusal(run, folder)
  if (refusal) return refusal
  if (!(await clean(run, folder, draft))) return { value: 'dirty' }
  const main = await hash(run, folder, 'refs/heads/main')
  const head = await hash(run, folder, 'HEAD')
  if (!main || !head) return failure
  const previous = await compare(run, folder, main, head)
  if (previous) return previous
  return fastForward(run, { folder, branch, draft, permitted, head, main })
}
interface Advance {
  folder: AbsolutePath
  branch: string
  draft: string | undefined
  permitted: () => boolean
  head: string
  main: string
}
async function fastForward(run: GitCall, { folder, branch, draft, permitted, head, main }: Advance): Promise<Outcome> {
  if ((await hash(run, folder, 'refs/heads/main')) !== main) return conflict
  if (!(await clean(run, folder, draft))) return { value: 'dirty' }
  if ((await hash(run, folder, 'HEAD')) !== head) return conflict
  if ((await run(folder, ['symbolic-ref', 'HEAD']))?.trim() !== 'refs/heads/' + branch) return conflict
  if (!permitted()) return { value: 'busy' }
  const result = await run(folder, [
    '-c',
    'submodule.recurse=false',
    'merge',
    '--ff-only',
    '--no-overwrite-ignore',
    '--no-autostash',
    '--no-edit',
    main
  ])
  if (result === undefined || (await hash(run, folder, 'HEAD')) !== main) return conflict
  return { value: 'advanced' }
}

export function createPersonalGit(
  platform: Pick<HostPlatform, 'runGit'>,
  login: () => Promise<string | undefined>,
  local = () => userInfo().username
): PersonalGit {
  const run = git(platform)
  const readTip: ReadTip = (root, branch) => personalTip(platform, run, root, branch)
  const inFlight = new Map<string, Promise<PrResult<PersonalTarget>>>()
  return {
    once(project, operation) {
      const previous = inFlight.get(project)
      if (previous) return previous
      const next = operation().finally(() => inFlight.delete(project))
      inFlight.set(project, next)
      return next
    },
    async username() {
      const value = (await login().catch(() => undefined)) ?? local()
      return value
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 81)
    },
    checkout: async (...input) => checkout(run, readTip, ...input).catch(() => failure),
    advance: async (folder, branch, draft, permitted) =>
      advance(run, folder, branch, draft, permitted).catch(() => failure)
  }
}
