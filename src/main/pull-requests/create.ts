/** Einen PR anlegen: Branch und Arbeitskopie reservieren oder eine freie übernehmen, zuordnen, Datensatz schreiben. */
import type { AbsolutePath } from '../../shared/brands'
import { isSafeRefName } from '../../shared/git/ref-name'
import type { PrCreate, PrDamage, PrReason, PrResult, PullRequest } from '../../shared/pull-requests'
import { checkouts, persist, recordText } from './files'
import { copyTickets } from './package-tickets'
import type { createProjectLock } from './project-lock'
import { newRecord } from './records'
import { damagedFor } from './second-record'
import { saveState } from './state'
import { open, type PrParts, type Workspace } from './workspace'

export interface PersonalCreation {
  current(): Promise<boolean>
  permits(branch: string, operationId: string): Promise<PrResult<true>>
  create(input: PrCreate): Promise<PrResult<PullRequest>>
}
type Read = (root: AbsolutePath, project: string) => Promise<PrResult<Workspace>>

export function createCreation(parts: PrParts, lock: ReturnType<typeof createProjectLock>, read: Read) {
  const { files, git, workContexts, prProfile } = parts

  async function existing(w: Workspace, input: PrCreate): Promise<PrResult<AbsolutePath>> {
    const path = w.catalog.branches.get(input.branch)
    if (!path) return { reason: 'missing' }
    const assigned = await workContexts.assignments(w.root)
    if (!('value' in assigned)) return { reason: 'unavailable' }
    const match = assigned.value.some(
      (link) => link.contextId === input.contextId && link.status === 'present' && link.path === path
    )
    if (!match) return { reason: 'forbidden' }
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
  /** Die beschädigte Akte zu diesem Branch (E298), auch wenn ihr Pull Request schon fertig wäre: Das sagt sie nicht sicher. */
  async function damageOn(w: Workspace, branch: string): Promise<PrDamage | undefined> {
    // Zwei Fassungen sind kein Schaden: Der Pull Request ist da, nur nicht speicherbar.
    const shown = w.view.items.find((p) => open(p) && p.branch === branch && p.damage && p.damage.kind !== 'copies')
    return (await damagedFor(files, w.catalog, branch)) ?? shown?.damage
  }
  /**
   * Was es für den Branch schon gibt. Eine beschädigte Akte geht vor, auch wenn der Pull Request aus dem Abgleich bekannt
   * ist: Ein anderer Name hülfe ihr nicht.
   */
  async function presentFor(w: Workspace, input: PrCreate): Promise<PrResult<PullRequest> | undefined> {
    const damage = await damageOn(w, input.branch)
    if (damage) return { reason: 'damaged', damage }
    const found = w.view.items.find((p) => open(p) && p.branch === input.branch)
    return found && duplicate(found, input)
  }
  async function create(w: Workspace, input: PrCreate): Promise<PrResult<PullRequest>> {
    const { contextId, branch, base } = input
    const failure = await validate(w, input)
    if (failure) return { reason: failure }
    const present = await presentFor(w, input)
    if (present) return present
    const key = files.hash.sha256OfText(JSON.stringify([w.project, contextId, branch, base]))
    const checkout = input.reuse ? await existing(w, input) : await reserve(w, branch, base, key)
    if ('reason' in checkout) return checkout
    const path = checkout.value
    const assigned = await workContexts.assign(w.root, contextId, path)
    if (!('value' in assigned)) return { reason: 'conflict' }
    const item = newRecord('pr-' + key.slice(0, 20), input)
    item.worktree = path
    const copy = await copyTickets(parts, w.root, path, item, input.copyPackageTickets)
    if (copy) return { reason: copy }
    const stored = await persist(files, path, item)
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
  async function permits(w: Workspace, branch: string, operationId?: string): Promise<PrResult<true>> {
    const damage = await damageOn(w, branch)
    if (damage) return { reason: 'damaged', damage }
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
    const current = async () => {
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
      permits: (branch, operationId) => onCurrent((w) => permits(w, branch, operationId)),
      create: (input) => onCurrent((w) => create(w, input))
    }
    return lock.now(project, () => work(make)) ?? { reason: 'busy' }
  }
  return { create, permits, withPersonal }
}
