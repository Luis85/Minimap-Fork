/** Zugriff auf die Aktivierungen im Profil. Revision, Erteilungsjournal und laufende Rechte prüft der Aufrufer. */
import * as v from 'valibot'
import { holderKey, isOwner, type Owner } from '../../shared/agent-api/caller'
import { profileAgentId } from '../../shared/agent-api/caller-tokens'
import type { AbsolutePath } from '../../shared/brands'
import {
  AGENT_ACTIVATIONS,
  type AgentActivation,
  type agentActivationSettings
} from '../../shared/setting-definitions/agent-activations'
import type { createSettingsLayer } from './layer'

type Layer = ReturnType<typeof createSettingsLayer<typeof agentActivationSettings>>
type Saved = { ok: true } | { reason: 'not-allowed' | 'invalid' | 'failed' }

function keyOf(id: string) {
  const agent = v.safeParse(profileAgentId, id)
  return agent.success ? holderKey({ kind: 'agent', agentId: agent.output }) : undefined
}

export function agentActivations(layer: Pick<Layer, 'current' | 'set' | 'watch'>) {
  return {
    current(folder: AbsolutePath, id: string): AgentActivation | undefined {
      const key = keyOf(id)
      return key === undefined ? undefined : layer.current(AGENT_ACTIVATIONS, folder)[key]
    },

    /** Ein Eintrag im Ordner des aufrufenden Fensters. Ohne Wert fällt nur dieser Eintrag weg. */
    async set(caller: Owner, id: string, value: AgentActivation | undefined): Promise<Saved> {
      const folder = caller.environment
      if (!isOwner(caller) || !folder) return { reason: 'not-allowed' }
      const key = keyOf(id)
      if (!key) return { reason: 'invalid' }
      // Die Schicht schreibt lokale Einstellungen synchron. Zwischen Lesen und Schreiben liegt kein Warten.
      const next = { ...layer.current(AGENT_ACTIVATIONS, folder) }
      if (value === undefined) delete next[key]
      else next[key] = value
      const result = await layer.set(AGENT_ACTIVATIONS, next, { caller, folder })
      if ('value' in result) return { ok: true }
      return { reason: 'reason' in result && result.reason === 'invalid' ? 'invalid' : 'failed' }
    },

    watch(listener: (folder: AbsolutePath) => void): () => void {
      return layer.watch(({ key, folder }) => {
        if (key === AGENT_ACTIVATIONS && folder) listener(folder)
      })
    }
  }
}
