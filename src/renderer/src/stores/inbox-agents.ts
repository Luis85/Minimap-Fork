/**
 * Die Minimap-Agenten der Umgebung mit Status und „Warum?“ (agents-actors-and-personas/71), wie sie Verzeichnis und
 * Composer der Inbox zeigen. Scheitert das Lesen, gibt es keine: Dann steht der mitgelieferte Agent auch nicht zur Wahl.
 */
import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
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

  const follow = followOnce(() => {
    agents.value = []
    return [
      followValue(
        api.minimapAgents.onChanged,
        // Ohne Vorgabe antwortet der Ersatz der API im Test nichts.
        api.minimapAgents.list,
        (value) => {
          agents.value = value ?? []
        },
        {
          onError: () => {
            agents.value = []
          }
        }
      )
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

  /** Lässt neu fragen, ob sie denken können; ein anderer Stand kommt über `changed`. */
  const refresh = (): void => void Promise.resolve(api.minimapAgents.list()).catch(() => undefined)

  return { agents, profiles, of, follow, stop, refresh }
})
