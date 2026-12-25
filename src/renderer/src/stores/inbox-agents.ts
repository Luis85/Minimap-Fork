/**
 * Die Minimap-Agenten der Umgebung mit Status und „Warum?“ (agents-actors-and-personas/71), wie sie Verzeichnis und
 * Composer der Inbox zeigen. Scheitert das Lesen, gibt es keine: Dann steht der mitgelieferte Agent auch nicht zur Wahl.
 */
import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import type { AgentOverview } from '../../../shared/contract/minimap-agents'
import { shippedAgentProfile } from '../../../shared/agent-profiles/shipped-agent'
import type { AgentProfile } from '../../../shared/agent-profiles/model'
import { followValue } from '../../../shared/contract/follow-value'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'

export const useInboxAgents = defineStore('inbox-agents', () => {
  const agents = shallowRef<readonly AgentOverview[]>([])
  /** Sie als Empfänger; der mitgelieferte hat kein Profil im Projekt. */
  const profiles = computed((): AgentProfile[] =>
    agents.value.flatMap(({ id, name }) => (id === shippedAgentProfile.id ? [{ ...shippedAgentProfile, name }] : []))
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
  return { agents, profiles, of, follow }
})
