/** Aktivierungen je Projektordner im Profil des Besitzers (agents-actors-and-personas/77, E102, E107). */
import { defineSettings } from './core'
import type { DefinedValue } from './definition'

export const AGENT_ACTIVATIONS = 'core.agentActivations'

export const agentActivationSettings = defineSettings({
  [AGENT_ACTIVATIONS]: {
    kind: 'list',
    title: 'agentAccess.settings.agents',
    scope: 'folder',
    local: true,
    rights: true,
    default: {},
    strictest: {},
    // Halterschlüssel statt nackter Profil-ID: Auch „constructor“ ist ein gültiger Profilname.
    keys: { maxLength: 106, pattern: '^agent:(?!minimap$)[a-z0-9]+(?:-[a-z0-9]+)*$' },
    maxItems: 1000,
    item: {
      kind: 'group',
      fields: {
        revision: {
          kind: 'text',
          title: 'nativeChat.blocks.data.revision',
          maxLength: 64,
          pattern: '^[a-f0-9]{64}$'
        },
        level: {
          kind: 'choice',
          title: 'agentAccess.request.level',
          options: [
            { value: 'view', title: 'agentAccess.levels.view' },
            { value: 'see', title: 'agentAccess.levels.see' },
            { value: 'control', title: 'agentAccess.levels.control' }
          ]
        }
      }
    }
  }
})

/** Die zum bestätigten Stand erteilte Stufe. Die wirksame Stufe begrenzt das Profil zusätzlich. */
export type AgentActivation = DefinedValue<(typeof agentActivationSettings)[typeof AGENT_ACTIVATIONS]['item']>
