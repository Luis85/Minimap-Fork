/**
 * Eine Probe-Erweiterung mit Operationen der Agenten-API (agenten-zugriff/24), nur in Tests: `probe.look` antwortet,
 * oder `probe-gone` (nicht da). Tests des Katalogs setzen sie mit `vi.mock('@src/shared/plugins', …)` hinter die echten
 * Kern-Erweiterungen; so zeigt sich, dass kein Teil des Kerns sie nennen muss.
 */
import * as v from 'valibot'
import { defineOperation } from '@src/shared/agent-api/define-operation'
import { definePlugin } from '@src/shared/plugins/define'

export const look = defineOperation({
  id: 'probe.look',
  useCase: 'test-the-gate',
  access: 'view',
  effect: 'read',
  needsApp: true,
  input: v.object({ gone: v.optional(v.boolean()) }),
  output: v.object({ seen: v.string() }),
  reasons: { 'probe-gone': 'absent' },
  description: 'Looks at the probe.'
})

export const operationProbe = definePlugin({
  id: 'probe',
  messages: { de: { probeGone: 'Probe fehlt' }, en: { probeGone: 'probe is gone' } },
  settings: {},
  menuCommands: {},
  pages: {},
  operations: [look],
  reasonWords: (m) => ({ 'probe-gone': m.probeGone })
})
