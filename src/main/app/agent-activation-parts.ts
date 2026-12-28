/** Aktivierungen je Ordner. Nur der geprüfte Inhalt darf die Stufe am Tor und die Laufzeit gemeinsam freigeben. */
import { isDeepStrictEqual } from 'node:util'
import type { AgentProfile } from '../../shared/agent-profiles/model'
import { readProfileFile } from '../../shared/agent-profiles/read'
import * as v from 'valibot'
import { accessFor, type AccessVerdict, type GrantLevel } from '../../shared/agent-api/access'
import { holderKey, holderOf, type Owner } from '../../shared/agent-api/caller'
import { profileAgentId, SESSION_AGENT_ID } from '../../shared/agent-api/caller-tokens'
import type { AgentDefinition } from '../../shared/agents/model'
import type { AbsolutePath } from '../../shared/brands'
import { MAX_AGENT_OVERVIEWS, type AgentOverview } from '../../shared/contract/minimap-agents'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import { createStateSource } from '../page/state-source'
import type { AccessRegister, GrantJournal } from '../agent-api'
import {
  effectiveLevel,
  projectAgents,
  readActivation,
  requestedLevel,
  revisionOf,
  type AgentActivations
} from '../agents'

type Files = Parameters<typeof readActivation>[0]
type Status = NonNullable<AgentOverview['activation']>
type Question = Parameters<AccessRegister['check']>[0]
interface Sources {
  files: Files
  store: AgentActivations
  journal: Pick<GrantJournal, 'give' | 'take'> | undefined
  platform: PathPlatform
  changed(): void
}
const notSaved = { reason: 'not-saved' } as const
const notRecorded = { reason: 'not-recorded' } as const
const changedProfile = { reason: 'profile-changed' } as const
const ok = { ok: true } as const

export function composeActivations({ files, store, journal, platform, changed }: Sources) {
  const updates = createStateSource<[AbsolutePath]>()
  const verified = new Map<string, { revision: string; requested: GrantLevel }>()
  const key = (root: AbsolutePath, id: string) => JSON.stringify([folderKey(root, platform), id])
  // Zwei Fenster desselben Ordners dürfen gleichzeitig prüfen. Nur die letzte Entscheidung gilt.
  const pending = new Map<string, symbol>()
  const activation = (root: AbsolutePath, id: string) => {
    const saved = store.current(root, id)
    return saved?.suspended ? undefined : saved?.revision
  }

  function status(root: AbsolutePath, id: string, agent?: AgentDefinition): Status {
    const saved = store.current(root, id)
    const valid = agent?.origin === 'project' && v.is(profileAgentId, id)
    const active = valid && saved && !saved.suspended && saved.revision === revisionOf(files, agent)
    return {
      state: active ? 'active' : saved ? 'changed' : 'inactive',
      effective: active ? effectiveLevel(requestedLevel(agent.profile ?? ''), saved.level) : 'view',
      canActivate: valid,
      canRevoke: !!saved
    }
  }

  function suspend(root: AbsolutePath, id: string, revision: string) {
    if (activation(root, id) !== revision) return
    verified.delete(key(root, id))
    store.suspend(root, id, revision)
    changed()
    updates.emit(root)
  }

  async function inspect(root: AbsolutePath, id: string, attempt?: symbol) {
    const before = activation(root, id)
    const read = await readActivation(files, root, id)
    if (attempt && pending.get(key(root, id)) !== attempt) return
    if (before && before !== read?.revision) suspend(root, id, before)
    return read
  }

  async function preview(caller: Owner, id: string) {
    const root = caller.environment
    if (!root) return
    const read = await inspect(root, id)
    const state = status(root, id, read?.definition)
    if (!read) return
    const { revision, profile, tree, tools, requested } = read
    const saved = state.state === 'active' && store.current(root, id)
    return {
      revision,
      profile,
      tree,
      tools: [...tools],
      requested,
      effective: state.effective,
      ...(saved ? { granted: saved.level } : {})
    }
  }

  async function activate(caller: Owner, id: string, revision: string, level: GrantLevel) {
    const environment = caller.environment
    const agent = v.safeParse(profileAgentId, id)
    if (!environment || !agent.success) return changedProfile
    const target = key(environment, id)
    const attempt = Symbol()
    pending.set(target, attempt)
    let read: Awaited<ReturnType<typeof inspect>>
    try {
      read = await inspect(environment, id, attempt)
      if (pending.get(target) !== attempt) return notSaved
    } finally {
      if (pending.get(target) === attempt) pending.delete(target)
    }
    if (!read || read.revision !== revision) return changedProfile
    const holder = holderKey({ kind: 'agent', agentId: agent.output })
    const fact = { environment, holder, level: effectiveLevel(read.requested, level) }
    if (!journal || 'reason' in journal.give({ kind: 'agent-activated', ...fact })) return notRecorded
    if ('reason' in store.set(caller, id, { revision, level })) {
      journal.take({ kind: 'agent-deactivated', environment, holder, way: 'not-saved' })
      return notSaved
    }
    verified.set(target, { revision, requested: read.requested })
    changed()
    updates.emit(environment)
    return ok
  }

  function revoke(caller: Owner, id: string) {
    const environment = caller.environment
    const agent = v.safeParse(profileAgentId, id)
    if (!environment || !agent.success) return notSaved
    const holder = holderKey({ kind: 'agent', agentId: agent.output })
    pending.delete(key(environment, id))
    const saved = store.set(caller, id, undefined)
    verified.delete(key(environment, id))
    journal?.take({
      kind: 'agent-deactivated',
      environment,
      holder,
      ...('reason' in saved && { way: 'not-saved' as const })
    })
    changed()
    updates.emit(environment)
    return 'reason' in saved ? notSaved : ok
  }

  async function validate(root: AbsolutePath, agent: AgentDefinition) {
    if (agent.origin === 'shipped') return true
    const read = await inspect(root, agent.id)
    return status(root, agent.id, read?.definition).state === 'active' && read?.revision === revisionOf(files, agent)
  }

  // Die Inbox kann noch ein altes Profil im Speicher haben, während schon das neue aktiviert ist.
  async function inboxActive(root: AbsolutePath, profile: AgentProfile) {
    if (!activation(root, profile.id)) return false
    const read = await inspect(root, profile.id)
    if (!read || status(root, profile.id, read.definition).state !== 'active') return false
    return isDeepStrictEqual(profile, readProfileFile(profile.id + '.md', read.profile))
  }

  async function definitions(root: AbsolutePath) {
    const previous = store.revisions(root)
    const rows = await projectAgents(files, root)
    const available = new Map(rows.flatMap((row) => ('definition' in row ? [[row.id, row.definition] as const] : [])))
    const result: AgentDefinition[] = []
    for (const [id, revision] of previous) {
      const agent = available.get(id)
      if (!agent || revisionOf(files, agent) !== revision) suspend(root, id, revision)
      else if (activation(root, id) === revision) result.push(agent)
    }
    return result
  }

  /** Auch nach dem Löschen des Profils bleibt die Erteilung widerrufbar. Die Übersicht
   * verleiht weder eine laufende Instanz noch das Recht, ohne Vorschau neu zu aktivieren. */
  function withRevocable(root: AbsolutePath, rows: AgentOverview[]): AgentOverview[] {
    const saved = store.revisions(root, true)
    const revokeOnly: Status = { state: 'changed', effective: 'view', canActivate: false, canRevoke: true }
    const result = rows.map((row) => {
      if (!saved.delete(row.id) || row.activation) return row
      return { ...row, activation: revokeOnly }
    })
    for (const id of saved.keys()) {
      result.push({
        id,
        name: id,
        status: 'inactive',
        project: 'profile-invalid',
        brain: false,
        activation: revokeOnly
      })
    }
    if (result.length <= MAX_AGENT_OVERVIEWS) return result
    // Kein fremdes Verzeichnis kann bereits erteilte Rechte aus der Liste verdrängen.
    const kept = result.filter((row) => row.activation?.canRevoke)
    const others = result.filter((row) => !row.activation?.canRevoke)
    return [...kept, ...others].slice(0, MAX_AGENT_OVERVIEWS)
  }

  async function prepare(root: AbsolutePath, id: string) {
    if (id === SESSION_AGENT_ID) return
    if (!activation(root, id)) {
      verified.delete(key(root, id))
      return
    }
    const read = await inspect(root, id)
    if (status(root, id, read?.definition).state === 'active' && read) {
      verified.set(key(root, id), { revision: read.revision, requested: read.requested })
    } else verified.delete(key(root, id))
  }

  function check(question: Question): AccessVerdict | undefined {
    const { caller } = question
    if (caller.kind !== 'minimap-agent' || caller.agentId === SESSION_AGENT_ID) return
    const { environment, agentId } = caller
    const saved = store.current(environment, agentId)
    const checked = verified.get(key(environment, agentId))
    const level =
      saved && !saved.suspended && checked?.revision === saved.revision && caller.agentRevision === saved.revision
        ? effectiveLevel(checked.requested, saved.level)
        : 'view'
    const verdict = accessFor({
      ...question,
      platform,
      now: Date.now(),
      records: [{ state: 'granted', until: 'app', holder: holderOf(caller), environment, level }]
    })
    return 'reason' in verdict ? { ...verdict, askable: false } : verdict
  }

  return {
    onChange: updates.on,
    preview,
    activate,
    revoke,
    activation,
    validate,
    inboxActive,
    activationStatus: status,
    withRevocable,
    definitions,
    prepare,
    check
  }
}
export type Activations = ReturnType<typeof composeActivations>
