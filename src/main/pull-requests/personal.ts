import * as v from 'valibot'
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import type { PersonalTarget, PrResult, PullRequest } from '../../shared/pull-requests'
import type { PersonalGit } from '../ports/personal-git'
import type { PersonalCreation } from './create'
import { identityIn } from './damaged-identity'
import { directory, recordPlace, recordSource } from './record-source'
import type { PlannedRecord } from './second-record'
import { open } from './workspace'
import type { PrParts, createPullRequests } from './index'

type Service = Pick<ReturnType<typeof createPullRequests>, 'list' | 'withPersonal'>
type Result = PrResult<PersonalTarget>
interface Scope {
  parts: PrParts
  root: AbsolutePath
  git: PersonalGit
  service: Service
  key: string
  project: string
}
const binding = v.object({
  username: v.string(),
  contextId: v.string(),
  id: v.string(),
  version: v.nullable(v.string())
})
type Binding = v.InferOutput<typeof binding>
const unavailable = { reason: 'unavailable' } as const
const conflict = { reason: 'conflict' } as const

async function version(parts: PrParts, path: AbsolutePath, id: string) {
  const entry = childEntry(ROOT_ENTRY, '.minimap', 'pull-requests', id + '.md')
  if (!entry) return
  const read = await parts.files.readText(path, entry)
  return 'text' in read ? read.version : undefined
}

// Eine wiederholte Anlage im selben Projekt greift auch nach Teilfehlern denselben Vorgang auf.
function operation(hex: string) {
  return [hex.slice(0, 8), hex.slice(8, 12), '4' + hex.slice(13, 16), 'a' + hex.slice(17, 20), hex.slice(20, 32)].join(
    '-'
  )
}

async function provision(
  scope: Scope,
  path: AbsolutePath,
  username: string,
  operationId: string,
  make: PersonalCreation
): Promise<PrResult<Binding>> {
  const { parts, root, key } = scope
  const branch = 'workspaces/' + username
  if (!(await make.current())) return { reason: 'stale' }
  // Vor dem ersten Arbeitsstand muss der Ablageort im reservierten Checkout benutzbar sein.
  const made = await parts.files.makeFolder(path, directory, { parents: true })
  if (typeof made !== 'string') return unavailable
  const folder = await parts.files.stat(path, directory)
  if ('reason' in folder || folder.kind !== 'folder' || !folder.writable) return unavailable
  if (!(await make.current())) return { reason: 'stale' }
  const draft = await parts.workContexts
    .as({ kind: 'user' })
    .create(root, { operationId, title: branch, entries: [], provenance: { origin: 'user' } })
  if (!('value' in draft)) return unavailable
  const contextId = draft.value.id
  if (!(await make.current())) return { reason: 'stale' }
  const assignment = await parts.workContexts.assign(root, contextId, path)
  if (!('value' in assignment)) return conflict
  const created = await make.create({
    title: branch,
    contextId,
    base: 'main',
    branch,
    tickets: [],
    description: '',
    reuse: true
  })
  if ('reason' in created) return created
  const { id } = created.value
  // Eine spätere Lesung belegt nur, dass die Akte da ist. Ohne Schreibbeleg aus
  // einer früher abgebrochenen Anlage darf Git für sie keine Ausnahme machen.
  if (!(await version(parts, path, id))) return unavailable
  if (!(await make.current())) return { reason: 'stale' }
  const value = { username, contextId, ...created.value }
  const saved = parts.prProfile.records.change((previous) =>
    previous?.[key] ? undefined : { ...previous, [key]: value }
  )
  return saved === 'saved' ? { value } : unavailable
}

async function assigned(scope: Scope, path: AbsolutePath, saved: Binding) {
  const links = await scope.parts.workContexts.assignments(scope.root)
  if (!('value' in links)) return false
  return links.value.some(
    (link) => link.contextId === saved.contextId && link.path === path && link.status === 'present'
  )
}
function matches(saved: Binding, path: AbsolutePath, pr: PullRequest) {
  return pr.worktree === path && pr.branch === 'workspaces/' + saved.username && pr.contextId === saved.contextId
}
async function advance(scope: Scope, path: AbsolutePath, saved: Binding, pr: PullRequest): Promise<Result> {
  const { parts, root } = scope
  // Auch eine lesbare Ersatzkopie kann gesperrt sein. Zur gespeicherten ID gilt vor den
  // Zuordnungsdaten der Grund, den die Liste für die maßgebliche Fassung nennt.
  if (pr.damage?.kind === 'copies') return { reason: 'copies' }
  if (pr.damage) return { reason: 'damaged', damage: pr.damage }
  if (!matches(saved, path, pr)) return conflict
  if (pr.closed || pr.merged || !pr.local) return { reason: 'blocked' }
  const target = await parts.workContexts.as({ kind: 'user' }).read(root, saved.contextId)
  if (!('value' in target) || (target.value.state ?? 'active') !== 'active') return { reason: 'blocked' }
  return synchronize(scope, path, saved, pr)
}
async function synchronize(scope: Scope, path: AbsolutePath, saved: Binding, pr: PullRequest): Promise<Result> {
  if (!(await assigned(scope, path, saved))) return conflict
  const { parts, root, git } = scope
  const { username } = saved
  const branch = 'workspaces/' + username
  const lease = await parts.git.nativeFolders.claimWriter(root, path, { kind: 'git' })
  if ('reason' in lease) return { value: { username, pr, sync: 'busy' } }
  try {
    const clean = (await version(parts, path, pr.id)) === saved.version
    const permitted = (await lease.value.checkWriters?.()) ?? (() => true)
    const result = await git.advance(path, branch, clean ? pr.id : undefined, permitted)
    return 'reason' in result ? result : { value: { username, pr, sync: result.value } }
  } finally {
    lease.value.dispose()
  }
}

async function resolve(scope: Scope): Promise<Result> {
  const { parts, key } = scope
  const read = parts.prProfile.records.read()
  if ('reason' in read) return unavailable
  const saved = v.safeParse(v.optional(binding), read.value?.[key])
  if (!saved.success) return unavailable
  return prepare(scope, saved.output)
}
async function prepare(scope: Scope, saved: Binding | undefined): Promise<Result> {
  if (!saved) return prepareNew(scope)
  const { root, git } = scope
  const found = await git.checkout(root, saved.username, undefined, { existingOnly: true })
  if ('reason' in found) return found.reason === 'unsupported' ? unavailable : found
  return found.value === root ? conflict : readTarget(scope, found.value, saved)
}
/** Vor dem Anlegen kann nur der Git-Stand zeigen, welche Akten der künftige Ordner enthält. */
function permitsRecord(planned: PlannedRecord[], branch: string, name: string, text: string): PrResult<true> {
  const source = recordSource(recordPlace(name), text)
  if (!source) return { value: true }
  const item = 'unread' in source ? source.unread.item : source.item
  if (item.damage) {
    const identity = identityIn(text)
    if (item.branch === branch || identity.branch === branch || identity.doubtful.includes(branch))
      return { reason: 'damaged', damage: item.damage }
  }
  if (item.branch === branch && open(item)) return conflict
  const readable = 'item' in source
  planned.push({ id: item.id, branch: readable ? item.branch : identityIn(text).branch, readable })
  return { value: true }
}

async function prepareNew(scope: Scope): Promise<Result> {
  const { root, git, service, key, parts } = scope
  const username = await git.username()
  const branch = 'workspaces/' + username
  const operationId = operation(parts.files.hash.sha256OfText(JSON.stringify([key, branch])))
  // Vor jeder Wirkung: Legte erst `create` das Veto ein, blieben Branch, Worktree, Arbeitsstand und Zuordnung zurück.
  const result = await service.withPersonal<{ path: AbsolutePath; saved: Binding }>(
    root,
    scope.project,
    async (make) => {
      const planned: PlannedRecord[] = []
      const found = await git.checkout(root, username, () => make.permits(branch, operationId, planned), {
        checkRecord: (name, text) => permitsRecord(planned, branch, name, text),
        current: make.current
      })
      if ('reason' in found) return found
      if (found.value === root) return conflict
      const held = await make.reserve(branch, operationId, found.value)
      if ('reason' in held) return held
      const saved = await provision(scope, found.value, username, operationId, make)
      return 'reason' in saved ? saved : { value: { path: found.value, saved: saved.value } }
    }
  )
  return 'reason' in result ? result : readTarget(scope, result.value.path, result.value.saved)
}
async function readTarget(scope: Scope, path: AbsolutePath, saved: Binding): Promise<Result> {
  const list = await scope.service.list(scope.root)
  if ('reason' in list) return list
  const pr = list.value.items.find((item) => item.id === saved.id)
  return pr ? advance(scope, path, saved, pr) : { reason: 'missing' }
}

export async function ensurePersonal(parts: PrParts, root: AbsolutePath, service: Service): Promise<Result> {
  const git = parts.ports.prPersonalGit
  if (!git) return unavailable
  try {
    const bound = await parts.workContexts.projectId(root)
    if (!('value' in bound)) return unavailable
    const key = 'workspace:' + bound.value
    return await git.once(key, () => resolve({ root, parts, git, key, project: bound.value, service }))
  } catch {
    return unavailable
  }
}
