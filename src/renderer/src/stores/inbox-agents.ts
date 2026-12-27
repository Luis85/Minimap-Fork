/**
 * Die Minimap-Agenten der Umgebung mit Status und „Warum?“ (agents-actors-and-personas/71), wie sie Verzeichnis und
 * Composer der Inbox zeigen. Scheitert das Lesen, gibt es keine: Dann steht der mitgelieferte Agent auch nicht zur Wahl.
 */
import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import type { GrantLevel } from '../../../shared/agent-api/access'
import { minimapAgents, type AgentOverview, type AgentThoughtRef } from '../../../shared/contract/minimap-agents'
import { shippedAgentProfile } from '../../../shared/agent-profiles/shipped-agent'
import type { AgentProfile } from '../../../shared/agent-profiles/model'
import { followValue } from '../../../shared/contract/follow-value'
import { inboxRequest } from '../agent-inbox/ipc'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'

export const useInboxAgents = defineStore('inbox-agents', () => {
  const agents = shallowRef<readonly AgentOverview[]>([])
  /** Sie als Empfänger; der mitgelieferte hat kein Profil im Projekt. */
  const profiles = computed((): AgentProfile[] =>
    agents.value.flatMap(({ id, name, project }) =>
      !project && id === shippedAgentProfile.id ? [{ ...shippedAgentProfile, name }] : []
    )
  )
  const of = (id: string): AgentOverview | undefined => agents.value.find((agent) => agent.id === id)

  let revision = 0
  const follow = followOnce(() => {
    const initial = ++revision
    agents.value = []
    return [
      followValue(
        api.minimapAgents.onChanged,
        // Ohne Vorgabe antwortet der Ersatz der API im Test nichts.
        api.minimapAgents.list,
        (value, event) => {
          if (!event && revision !== initial) return
          ++revision
          agents.value = value ?? []
        },
        {
          onError: () => {
            if (initial === revision) agents.value = []
          }
        }
      ),
      () => {
        ++revision
      }
    ]
  })
  /** Stoppt einen Gedanken; die Nachricht bleibt, und der neue Stand kommt über `changed`. */
  function stop(thought: AgentThoughtRef): Promise<{ ok: true } | { reason: 'not-running' }> {
    const refused = { reason: 'not-running' } as const
    return inboxRequest(minimapAgents.stop.input, thought, api.minimapAgents.stop, {
      invalid: refused,
      failed: refused
    })
  }

  /** Ein ruhendes Projektprofil löst keinen Takt aus. Ein neueres Ereignis hat Vorrang vor der Antwort. */
  async function refresh(): Promise<void> {
    const request = ++revision
    const value = await Promise.resolve(api.minimapAgents.list()).catch(() => undefined)
    if (request === revision && value) agents.value = value
  }

  async function previewActivation(agent: string) {
    const reply = await api.agentAccess.previewActivation({ agent }).catch(() => undefined)
    return reply && 'ok' in reply ? reply.value : undefined
  }

  async function updated(request: Promise<{ ok: true } | { reason: string }>): Promise<boolean> {
    const reply = await request.catch(() => undefined)
    await refresh()
    return !!reply && 'ok' in reply
  }

  const activate = (agent: string, revision: string, level: GrantLevel) =>
    updated(api.agentAccess.activateAgent({ agent, revision, level }))
  const revokeActivation = (agent: string) => updated(api.agentAccess.revokeActivation({ agent }))

  return { agents, profiles, of, follow, stop, refresh, previewActivation, activate, revokeActivation }
})
