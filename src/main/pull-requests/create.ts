/** Einen PR anlegen: Branch und Arbeitskopie reservieren oder eine freie übernehmen, zuordnen, Datensatz schreiben. */
import type { AbsolutePath } from '../../shared/brands'
import { isSafeRefName } from '../../shared/git/ref-name'
import type { PrCreate, PrReason, PrResult, PullRequest } from '../../shared/pull-requests'
import type { CheckoutLease } from '../ports/native-folders'
import { checkouts, persist, recordText } from './files'
import { copyTickets } from './package-tickets'
import type { createProjectLock } from './project-lock'
import { newRecord } from './records'
import { checkoutConflict, copiesFor, damagedFor, type PlannedRecord } from './second-record'
import { saveState } from './state'
import { open, type PrParts, type Workspace } from './workspace'

export interface PersonalCreation {
  current(): Promise<boolean>
  permits(branch: string, operationId: string, planned?: readonly PlannedRecord[]): Promise<PrResult<true>>
  reserve(branch: string, operationId: string, path: AbsolutePath): Promise<PrResult<true>>
  create(input: PrCreate): Promise<PrResult<{ id: string; version: string | null }>>
}
type Read = (root: AbsolutePath, project: string) => Promise<PrResult<Workspace>>

interface Held {
  branch: string
  path: AbsolutePath
  lease: CheckoutLease
}

/** Bei der persönlichen Anlage hält der Dienst den Ordner bereits selbst bis zur letzten Zuordnung. */
async function stillFree({ lease }: Held): Promise<boolean> {
  const valid = await lease.checkWriters?.()
  return valid?.() ?? true
}

export function createCreation(parts: PrParts, lock: ReturnType<typeof createProjectLock>, read: Read) {
  const { files, git, workContexts, prProfile } = parts

  async function existing(w: Workspace, input: PrCreate, held?: Held): Promise<PrResult<AbsolutePath>> {
    const path = w.catalog.branches.get(input.branch)
    if (!path) return { reason: 'missing' }
    const assigned = await workContexts.assignments(w.root)
    if (!('value' in assigned)) return { reason: 'unavailable' }
    const match = assigned.value.some(
      (link) => link.contextId === input.contextId && link.status === 'present' && link.path === path
    )
    if (!match) return { reason: 'forbidden' }
    if (held) {
      if (held.path !== path || held.branch !== input.branch) return { reason: 'stale' }
      return (await stillFree(held)) ? { value: path } : { reason: 'busy' }
    }
    const choices = await git.nativeFolders.list(w.root)
    if (!('value' in choices) || !choices.value.some((choice) => choice.path === path && !choice.busy))
      return { reason: 'busy' }
    return { value: path }
  }

  async function reserve(w: Workspace, branch: string, base: string, key: string): Promise<PrResult<AbsolutePath>> {
    const previous = w.state.pending[key]
    if (previous) {
      const real = w.catalog.branches.get(branch)
      return real && real === previous ? { value: real } : { reason: 'stale' }
    }
    if (w.catalog.branches.has(branch)) return { reason: 'conflict' }
    const made = await git.worktrees.create(w.root, {
      kind: 'new',
      base,
      short: key.slice(0, 10),
      pullRequestBranch: branch
    })
    if ('reason' in made) return { reason: made.reason === 'exists' ? 'conflict' : 'unavailable' }
    const path = (await checkouts(w.root, git)).get(branch)
    if (!path) return { reason: 'missing' }
    w.state.pending[key] = path
    if (!saveState(prProfile, w.project, w.state)) return { reason: 'stale' }
    return { value: path }
  }
  async function validate(w: Workspace, input: PrCreate): Promise<PrReason | undefined> {
    const { branch, base, contextId } = input
    if (!input.title.trim() || !isSafeRefName(branch) || !isSafeRefName(base) || branch === base) return 'invalid'
    // Vor der Arbeitskopie: Danach bliebe sie ohne Akte stehen.
    if ('reason' in recordText(newRecord('pr-neu', input))) return 'invalid'
    const context = await workContexts.as({ kind: 'user' }).read(w.root, contextId)
    if (!('value' in context)) return 'missing'
    if (context.value.state && context.value.state !== 'active') return 'blocked'
  }
  function duplicate(found: PullRequest, input: PrCreate): PrResult<PullRequest> {
    if (
      found.local &&
      found.contextId === input.contextId &&
      found.base === input.base &&
      found.worktree &&
      found.title === input.title
    )
      return { value: found }
    return { reason: 'conflict' }
  }
  /** Ein Schaden hat Vorrang. Bei zwei offenen Fassungen ist jeder genannte Branch gesperrt (E298, M2-90). */
  async function refusalOn(w: Workspace, branch: string): Promise<PrResult<never> | undefined> {
    const shown = w.view.items.find((p) => open(p) && p.branch === branch && p.damage && p.damage.kind !== 'copies')
    const damage = (await damagedFor(files, w.catalog, branch)) ?? shown?.damage
    if (damage) return { reason: 'damaged', damage }
    if (copiesFor(w.catalog, branch)) return { reason: 'copies' }
    if (w.catalog.duplicateCheckouts.has(branch)) return { reason: 'conflict' }
  }
  /**
   * Was es für den Branch schon gibt. Eine beschädigte Akte geht vor, auch wenn der Pull Request aus dem Abgleich bekannt
   * ist: Ein anderer Name hülfe ihr nicht.
   */
  async function presentFor(w: Workspace, input: PrCreate): Promise<PrResult<PullRequest> | undefined> {
    const refusal = await refusalOn(w, input.branch)
    if (refusal) return refusal
    const found = w.view.items.find((p) => open(p) && p.branch === input.branch)
    return found && duplicate(found, input)
  }
  /** Zwischen dem Reservieren und Schreiben kann Git den Branch wechseln. Die Zusage des
   * Schreibers nach der letzten Abfrage noch einmal ohne weitere Wartezeit auswerten. */
  async function beforeRecord(
    { root, project }: Pick<Workspace, 'root' | 'project'>,
    held: Held
  ): Promise<'stale' | 'busy' | undefined> {
    const valid = await held.lease.checkWriters?.()
    const bound = await workContexts.projectId(root)
    if (!('value' in bound) || bound.value !== project) return 'stale'
    if ((await checkouts(root, git)).get(held.branch) !== held.path) return 'stale'
    if (valid && !valid()) return 'busy'
  }
  async function create(w: Workspace, input: PrCreate, held?: Held): Promise<PrResult<PullRequest>> {
    const { contextId, branch, base } = input
    const failure = await validate(w, input)
    if (failure) return { reason: failure }
    const present = await presentFor(w, input)
    if (present) return present
    const key = files.hash.sha256OfText(JSON.stringify([w.project, contextId, branch, base]))
    const checkout = input.reuse ? await existing(w, input, held) : await reserve(w, branch, base, key)
    if ('reason' in checkout) return checkout
    const path = checkout.value
    // Die persönliche Anlage hat bereits zugeordnet; existing hat genau diese Zuordnung bestätigt.
    if (!held) {
      const assigned = await workContexts.assign(w.root, contextId, path)
      if (!('value' in assigned)) return { reason: 'conflict' }
    }
    const item = newRecord('pr-' + key.slice(0, 20), input)
    item.worktree = path
    const copy = await copyTickets(parts, w.root, path, item, input.copyPackageTickets)
    if (copy) return { reason: copy }
    const stored = await persist(
      files,
      path,
      item,
      undefined,
      held && {
        beforeWrite: () => beforeRecord(w, held),
        published(version) {
          w.state.initialDraft = { id: item.id, contextId, branch, version }
        }
      }
    )
    if ('value' in stored) {
      delete w.state.pending[key]
      w.state.order = [...w.view.items.filter(open).map((p) => p.id), item.id]
      if (!saveState(prProfile, w.project, w.state)) return { reason: 'stale' }
    }
    return stored
  }
  /**
   * Ein anderer offener Pull Request sperrt die persönliche Anlage schon vor dem Checkout. Nach einem
   * Teilfehler darf derselbe Vorgang die fehlende Bindung im Profil ergänzen. Titel und Branch allein
   * belegen das nicht, dafür zählt die erste Revision des zugeordneten Arbeitsstands.
   */
  async function permits(
    w: Workspace,
    branch: string,
    operationId?: string,
    planned?: readonly PlannedRecord[]
  ): Promise<PrResult<true>> {
    const refusal = await refusalOn(w, branch)
    if (refusal) return refusal
    if (planned?.length && (await checkoutConflict(files, w.catalog, branch, planned))) return { reason: 'copies' }
    const matches = w.view.items.filter((p) => open(p) && p.branch === branch)
    if (!matches.length) return { value: true }
    const [found] = matches
    if (!operationId || matches.length !== 1 || !found?.contextId || !found.worktree) return { reason: 'conflict' }
    if (
      !found.local ||
      found.damage ||
      found.title !== branch ||
      found.base !== 'main' ||
      w.catalog.branches.get(branch) !== found.worktree
    )
      return { reason: 'conflict' }
    const first = await workContexts.as({ kind: 'user' }).revision(w.root, found.contextId, 1)
    if (!('value' in first) || first.value.operationId !== operationId) return { reason: 'conflict' }
    return { value: true }
  }
  /**
   * Zwischen dem Veto und der Anlage darf kein zweiter Auftrag denselben Branch belegen. Nach dem
   * Checkout gehört die neue Arbeitskopie zum Projekt, deshalb vor dem Schreiben nochmals einlesen.
   */
  async function withPersonal<T>(
    root: AbsolutePath,
    project: string,
    work: (make: PersonalCreation) => Promise<PrResult<T>>
  ): Promise<PrResult<T>> {
    let held: Held | undefined
    const current = async () => {
      if (held) return !(await beforeRecord({ root, project }, held))
      const bound = await workContexts.projectId(root)
      return 'value' in bound && bound.value === project
    }
    async function onCurrent<U>(action: (w: Workspace) => Promise<PrResult<U>>): Promise<PrResult<U>> {
      if (!(await current())) return { reason: 'stale' }
      const refreshed = await read(root, project)
      return 'value' in refreshed ? action(refreshed.value) : refreshed
    }
    const make: PersonalCreation = {
      current,
      permits: (branch, operationId, planned) => onCurrent((w) => permits(w, branch, operationId, planned)),
      reserve: (branch, operationId, path) =>
        onCurrent(async (w) => {
          if (held) return { reason: 'busy' }
          const allowed = await permits(w, branch, operationId)
          if ('reason' in allowed) return allowed
          if (w.catalog.branches.get(branch) !== path) return { reason: 'stale' }
          const claimed = await git.nativeFolders.claimWriter(root, path, { kind: 'git' })
          if ('reason' in claimed) return { reason: 'busy' }
          held = { branch, path, lease: claimed.value }
          return { value: true }
        }),
      create: (input) =>
        onCurrent(async (w) => {
          if (!held || held.branch !== input.branch) return { reason: 'stale' }
          const result = await create(w, input, held)
          if ('reason' in result) return result
          const { id } = result.value
          const first = w.state.initialDraft
          const same = first?.id === id && first.contextId === input.contextId && first.branch === input.branch
          return { value: { id, version: same ? first.version : null } }
        })
    }
    const run = async () => {
      try {
        return await work(make)
      } finally {
        held?.lease.dispose()
      }
    }
    return lock.now(project, run) ?? { reason: 'busy' }
  }
  return { create, permits, withPersonal }
}
