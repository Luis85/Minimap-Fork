/** Aktivierungen auf diesem Rechner (agents-actors-and-personas/77, E43, E102). Der Aufrufer prüft die Revision. */
import * as v from 'valibot'
import { GRANT_LEVELS } from '../../shared/agent-api/access'
import { isOwner, type Owner } from '../../shared/agent-api/caller'
import { profileAgentId } from '../../shared/agent-api/caller-tokens'
import type { AbsolutePath } from '../../shared/brands'
import type { AgentActivationFiles } from '../ports/agent-activations'

const revisionSchema = v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/))
const approval = v.strictObject({ revision: revisionSchema, level: v.picklist(GRANT_LEVELS) })
type Approval = v.InferOutput<typeof approval>
export type AgentActivation = Approval & { suspended?: true }

const entry = v.strictObject({ id: profileAgentId, ...approval.entries, suspended: v.exactOptional(v.literal(true)) })
const activationFile = v.strictObject({
  format: v.literal(1),
  folder: v.string(),
  agents: v.pipe(
    v.array(entry),
    v.maxLength(1000),
    v.check((rows) => new Set(rows.map(({ id }) => id)).size === rows.length)
  )
})

type Saved = { ok: true } | { reason: 'not-allowed' | 'invalid' | 'failed' }

/** Nur eine fehlende Datei ist leer. Ein fremder Stand wird weder teilweise übernommen noch überschrieben. */
function entries(raw: unknown, folder: string) {
  if (raw === undefined) return []
  const read = v.safeParse(activationFile, raw)
  return read.success && read.output.folder === folder ? read.output.agents : undefined
}

export function createAgentActivations(files: AgentActivationFiles) {
  // Scheitert das Speichern, gilt die Sperre zumindest in diesem Prozess bis zum nächsten ausdrücklichen Setzen.
  const failed = new Set<string>()
  const key = (folder: string, id: string, revision?: string) => JSON.stringify([folder, id, revision])

  return {
    revisions(folder: AbsolutePath, includeSuspended = false): Map<string, string> {
      const read = files.read(folder)
      const rows = read.ok && entries(read.value, files.key(folder))
      const visible = rows ? rows.filter((row) => includeSuspended || !row.suspended) : []
      return new Map(visible.map((row) => [row.id, row.revision]))
    },

    /** Ohne gültigen Eintrag ruht der Agent. Ein alter Stand aus dem Speicher gilt nie. */
    current(folder: AbsolutePath, id: string): AgentActivation | undefined {
      const read = files.read(folder)
      if (!read.ok) return
      const place = files.key(folder)
      const found = entries(read.value, place)?.find((item) => item.id === id)
      if (!found) return
      const { revision, level } = found
      const suspended = found.suspended || failed.has(key(place, id)) || failed.has(key(place, id, revision))
      return { revision, level, ...(suspended && { suspended: true }) }
    },

    /** Ein Eintrag im Ordner des aufrufenden Fensters, ohne Wert fällt nur dieser Eintrag weg. */
    set(caller: Owner, id: string, value: Approval | undefined): Saved {
      const folder = caller.environment
      if (!isOwner(caller) || !folder) return { reason: 'not-allowed' }
      const agent = v.safeParse(profileAgentId, id)
      if (!agent.success || (value !== undefined && !v.is(approval, value))) return { reason: 'invalid' }
      const place = files.key(folder)
      const result = files.update(folder, (raw) => {
        const before = entries(raw, place)
        if (!before) return
        const agents = before.filter((item) => item.id !== id)
        if (value) agents.push({ id: agent.output, ...value })
        const next = { format: 1, folder: place, agents }
        return v.is(activationFile, next) ? next : undefined
      })
      if (!result.ok) {
        if (!value) failed.add(key(place, id))
        return { reason: 'failed' }
      }
      failed.delete(key(place, id))
      if (value) failed.delete(key(place, id, value.revision))
      return { ok: true }
    },

    /** Eine verspätete Meldung über die alte Revision sperrt keine inzwischen neu erteilte Freigabe. */
    suspend(folder: AbsolutePath, id: string, revision: string): Saved {
      if (!v.is(profileAgentId, id) || !v.is(revisionSchema, revision)) return { reason: 'invalid' }
      const place = files.key(folder)
      const target = key(place, id, revision)
      let skipped = false
      const result = files.update(folder, (raw) => {
        const agents = entries(raw, place)
        if (!agents) return
        const found = agents.find((item) => item.id === id && item.revision === revision)
        if (!found || found.suspended) {
          skipped = true
          return
        }
        found.suspended = true
        return { format: 1, folder: place, agents }
      })
      if (!result.ok && !skipped) {
        failed.add(target)
        return { reason: 'failed' }
      }
      failed.delete(target)
      return { ok: true }
    }
  }
}

export type AgentActivations = ReturnType<typeof createAgentActivations>
