/**
 * Die Bitten der Agenten um die Freigabe einer Fassung (checks/11). Eine Bitte erteilt nichts; erst `decide`, das nur der
 * Mensch erreicht, ruft `grant` mit den Rechten, die er sah. Auch jede andere Freigabe läuft durch `grant` hier: Dabei
 * hält der Dienst fest, welche Dateien galten, und erledigt eine offene Bitte um dieselbe Fassung.
 */
import { createHash, randomUUID } from 'node:crypto'
import { holderKey } from '../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../shared/brands'
import type { RunGrant, RunReason } from '../../../shared/contract/workflow-runs'
import { fullyShown, MOST_REQUESTS, type GrantRequest } from '../../../shared/workflows/grant-requests'
import type { ContributedSources, WorkflowSource } from '../../ports/contributed-workflows'
import { agentView } from '../../ports/data-folder'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { AskedVersion, GrantRequests } from '../../ports/grant-requests'
import type { WorkflowCipher } from '../../ports/workflow-cipher'
import type { WorkflowProfile } from '../../ports/workflow-profile'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import { createSecretGuard, sensitive, type createWorkflowLibrary } from '../../workflows'
import { approvalOf, createRequestStorage, type StoredRequest } from './storage'
import { changedSources, rightsOf } from './view'

interface Parts extends Pick<WorkflowRuns, 'grant' | 'preview'> {
  environment: AbsolutePath
  data: WorkflowProfile
  files: EnvironmentFiles
  cipher?: WorkflowCipher | undefined
  library: Pick<ReturnType<typeof createWorkflowLibrary>, 'version'>
  /** Die Dateien, aus denen eine Erweiterung eine Fassung ableitete. */
  sourcesOf?: ContributedSources | undefined
  /** Dort sucht `sourcesOf`, was der Ordner der Umgebung nicht enthält (checks/13). */
  worktrees?: (() => readonly AbsolutePath[]) | undefined
  /** Eine Bitte kam dazu, ging oder ist entschieden. */
  changed: () => void
}
type Asked = Pick<StoredRequest, 'id' | 'workflow' | 'name' | 'askers' | 'reason' | 'askedAt'>
type Live = Exclude<Awaited<ReturnType<WorkflowRuns['preview']>>, { reason: unknown }>

const unavailable = { reason: 'unavailable' } as const
const notFound = { reason: 'not-found' } as const
const sameVersion = (a: AskedVersion, b: AskedVersion) => a.id === b.id && a.version === b.version && a.file === b.file
const isOpen = ({ state }: StoredRequest) => state === 'open'

/** Gibt es noch etwas zu erteilen? Was kein Recht braucht, läuft ohne Freigabe. */
const allowed = ({ plan, granted, calls = [] }: Live) =>
  [{ plan, granted }, ...calls].every((one) => one.granted || !one.plan.permissions.length)

/** Um eine Fassung, die dieser Aufrufer nicht sieht, bittet er auch nicht. */
export const askingFor = (requests: GrantRequests, { preview }: Pick<WorkflowRuns, 'preview'>): GrantRequests => ({
  ...requests,
  async ask(asker, version, reason) {
    const seen = await preview(version)
    return 'reason' in seen ? { reason: seen.reason } : requests.ask(asker, version, reason)
  }
})

export function createGrantRequests(parts: Parts) {
  const { environment, data, preview } = parts
  const storage = createRequestStorage(data, environment)

  function write(...of: Parameters<typeof storage.change>): boolean {
    const saved = storage.change(...of)
    if (saved) parts.changed()
    return saved
  }
  const decided = (row: StoredRequest, state: StoredRequest['state']): StoredRequest => ({
    ...row,
    ...{ state, decidedAt: Date.now() }
  })
  const settle = (ids: ReadonlyMap<string, StoredRequest['state']>) =>
    write((own) => own.map((row) => (isOpen(row) && ids.has(row.id) ? decided(row, ids.get(row.id)!) : row)))

  async function sourcesOf(version: { id: string; version: string }) {
    for (const folder of [environment, ...(parts.worktrees?.() ?? [])]) {
      const found = await parts.sourcesOf?.(agentView(parts.files), folder, version)
      if (found) return found
    }
    return undefined
  }

  /** Die Dateien jeder Fassung im Plan; ohne die, die keine Erweiterung ableitete. */
  async function sourcesIn({ plan, calls = [] }: Live) {
    const versions = [plan, ...calls.map((called) => called.plan)]
    const found = await Promise.all(
      versions.map(async ({ id, version }) => ({
        workflow: id,
        sources: await sourcesOf({ id, version })
      }))
    )
    return found.flatMap(({ workflow, sources }): { workflow: string; sources: readonly WorkflowSource[] }[] =>
      sources ? [{ workflow, sources }] : []
    )
  }

  async function secretIn(value: unknown): Promise<((of: unknown) => boolean) | undefined> {
    const guard = createSecretGuard(data, environment, parts.cipher)
    await guard.ready
    if (!guard.available()) return undefined
    const secret = (of: unknown) => sensitive(of, guard.contains)
    return secret(value) ? () => true : secret
  }

  /** Was der Mensch an einer offenen Bitte sieht. */
  async function shown(row: Asked, live: Live): Promise<GrantRequest | undefined> {
    const doc = await parts.library.version(row.workflow)
    const secret = await secretIn('')
    const stored = storage.read()
    if ('reason' in doc || !secret || !stored) return undefined
    const { plan, granted = false, calls = [] } = live
    const content = {
      rights: rightsOf({ plan, granted, definition: doc.definition }, calls),
      ...changedSources(await sourcesIn(live), stored.approvals, secret)
    }
    // Auch die Schlüssel zählen: An ihnen hängt die Freigabe, nicht an den Worten.
    const keys = [live.plan, ...calls.map((called) => called.plan)]
    const seen = createHash('sha256')
      .update(JSON.stringify([row.workflow, keys, content]))
      .digest('hex')
    const { id, workflow, name, reason, askedAt } = row
    return { id, workflow, name, askers: row.askers.map((one) => one.name), reason, askedAt, ...content, seen }
  }

  /** Die offenen Bitten mit ihrem heutigen Plan; was sich inzwischen erledigt hat, ist danach entschieden. */
  async function current(): Promise<{ row: StoredRequest; live: Live }[] | undefined> {
    const rows = storage.read()?.requests.filter(isOpen)
    if (!rows) return undefined
    const settled = new Map<string, StoredRequest['state']>()
    const found: { row: StoredRequest; live: Live }[] = []
    for (const row of rows) {
      const live = await preview(row.workflow)
      if ('reason' in live) {
        // Was nur gerade nicht geht, etwa ein abgemeldeter Anbieter, lässt die Bitte stehen.
        if (live.reason === 'changed') settled.set(row.id, 'expired')
      } else if (allowed(live)) settled.set(row.id, 'granted')
      else found.push({ row, live })
    }
    if (settled.size) settle(settled)
    return found
  }

  const ask: GrantRequests['ask'] = async ({ holder, name: asker }, version, reason) => {
    const live = await preview(version)
    if ('reason' in live) return { reason: live.reason }
    if (allowed(live)) return { reason: 'granted' }
    const secret = await secretIn(reason)
    if (!secret) return unavailable
    if (secret(reason)) return { reason: 'sensitive' }
    const doc = await parts.library.version(version)
    if ('reason' in doc) return { reason: 'changed' }
    await current()
    const by = { holder: holderKey(holder), name: asker }
    let answer: Awaited<ReturnType<GrantRequests['ask']>> = unavailable
    const saved = write((own) => {
      const same = own.filter((row) => sameVersion(row.workflow, version))
      if (same.some(({ state }) => state === 'declined')) {
        answer = { reason: 'declined' }
        return own
      }
      const open = same.find(isOpen)
      if (open) {
        answer = { request: open.id }
        if (open.askers.some((one) => one.holder === by.holder)) return own
        return own.map((row) => (row === open ? { ...row, askers: [...row.askers, by] } : row))
      }
      const mine = own.filter((row) => isOpen(row) && row.askers.some((one) => one.holder === by.holder))
      if (mine.length >= MOST_REQUESTS) {
        answer = { reason: 'too-many-requests' }
        return own
      }
      const { id, version: number, file } = version
      const row: StoredRequest = {
        ...{ id: randomUUID(), environment, workflow: { id, version: number, file } },
        ...{ name: doc.definition.name || id, askers: [by], reason, askedAt: Date.now(), state: 'open' }
      }
      answer = { request: row.id }
      return [...own, row]
    })
    return saved ? answer : unavailable
  }

  const of: GrantRequests['of'] = async (holder) => {
    const open = await current()
    const all = storage.read()?.requests
    if (!open || !all) return unavailable
    const key = holderKey(holder)
    return all
      .filter(({ askers }) => askers.some((one) => one.holder === key))
      .map(({ id: request, workflow, state }) => ({ request, ...workflow, state }))
  }

  const withdraw: GrantRequests['withdraw'] = (holder, id) => {
    const key = holderKey(holder)
    let found = false
    const saved = write((own) =>
      own.flatMap((row) => {
        if (row.id !== id || !isOpen(row) || !row.askers.some((one) => one.holder === key)) return [row]
        found = true
        // Bat auch ein anderer darum, bleibt die Bitte seine.
        const askers = row.askers.filter((one) => one.holder !== key)
        return askers.length ? [{ ...row, askers }] : []
      })
    )
    if (!saved) return unavailable
    return found ? { ok: true } : notFound
  }

  const pending: GrantRequests['pending'] = async () => {
    const open = await current()
    if (!open) return unavailable
    const views = await Promise.all(open.map(({ row, live }) => shown(row, live)))
    return views.filter((one) => one !== undefined)
  }

  const decide: GrantRequests['decide'] = async ({ request, seen, decision }, complete = false) => {
    const open = await current()
    if (!open) return unavailable
    const found = open.find(({ row }) => row.id === request)
    if (!found) return notFound
    if (decision === 'decline') return settle(new Map([[request, 'declined']])) ? { ok: true } : unavailable
    return grantShown(found, seen, complete)
  }

  /** Erteilt, was `shown` gerade zeigt, wenn der Mensch genau das sah. */
  async function grantShown({ row, live }: { row: Asked; live: Live }, seen: string, complete: boolean) {
    const view = await shown(row, live)
    if (!view) return unavailable
    if (view.seen !== seen) return { reason: 'changed' } as const
    if (complete && !fullyShown(view)) return { reason: 'incomplete' } as const
    const keysOf = ({ permissions }: Live['plan']) => permissions.map(({ key }) => key)
    const calls = (live.calls ?? []).map(({ plan }) => ({ file: plan.file, keys: keysOf(plan) }))
    const granted = await grant({ kind: 'version', ...row.workflow, keys: keysOf(live.plan), calls })
    return 'reason' in granted ? { reason: granted.reason } : ({ ok: true } as const)
  }

  /** Eine Fassung, um die niemand bat, wie eine Bitte: So sieht und erteilt der Mensch sie auf demselben Weg. */
  async function unasked(
    workflow: AskedVersion
  ): Promise<{ row: Asked; live: Live } | { reason: RunReason | 'granted' }> {
    const live = await preview(workflow)
    if ('reason' in live) return { reason: live.reason }
    if (allowed(live)) return { reason: 'granted' }
    const doc = await parts.library.version(workflow)
    if ('reason' in doc) return { reason: 'changed' }
    const { id, version, file } = workflow
    const name = doc.definition.name || id
    return {
      row: { id: file, workflow: { id, version, file }, name, askers: [], reason: '', askedAt: Date.now() },
      live
    }
  }
  const look: GrantRequests['look'] = async (version) => {
    const found = await unasked(version)
    return 'reason' in found ? found : ((await shown(found.row, found.live)) ?? unavailable)
  }
  const approve: GrantRequests['approve'] = async (version, seen) => {
    const found = await unasked(version)
    return 'reason' in found ? found : grantShown(found, seen, true)
  }

  /** Erteilt wie bisher; bei einer Fassung bleibt, welche Dateien dabei galten. */
  async function grant(input: RunGrant): ReturnType<WorkflowRuns['grant']> {
    const live = input.kind === 'version' ? await preview(input) : undefined
    const sources = live && 'plan' in live ? await sourcesIn(live) : []
    const granted = await parts.grant(input)
    if ('reason' in granted || input.kind !== 'version') return granted
    const mine = (row: StoredRequest) => isOpen(row) && sameVersion(row.workflow, input)
    const rows = storage.read()?.requests ?? []
    if (sources.length || rows.some(mine)) {
      // Scheitert das Festhalten, gilt die Freigabe trotzdem; beim nächsten Mal steht dann der ältere Stand daneben.
      write(
        (own) => own.map((row) => (mine(row) ? decided(row, 'granted') : row)),
        sources.map(({ workflow, sources: files }) => approvalOf(environment, workflow, files))
      )
    }
    return granted
  }

  return { grant, requests: { ask, of, withdraw, pending, decide, look, approve } satisfies GrantRequests }
}
