/**
 * Die Handler von `catalog.list` und `catalog.describe` (agenten-zugriff/39). Welche Operationen es für den Aufrufer
 * gibt, sagt allein das Tor (`AgentApiGate.available`); `catalog.describe` sucht nur darin. Eine unbekannte Kennung,
 * eine nur für eigene Läufe und eine Operation einer ausgeschalteten Erweiterung sind darum dieselbe Antwort
 * `not-found`. Kein Handler fragt das Register der Zugriffe.
 */
import type { Caller } from '../../../shared/agent-api/caller'
import { AGENT_OPERATIONS } from '../../../shared/agent-api/catalog'
import {
  AGENT_API_REASONS,
  findOperation,
  reasonClass,
  traitsOf,
  type AgentOperation,
  type OperationCatalog
} from '../../../shared/agent-api/define-operation'
import { operationOfTool, publishedSchemasOf } from '../../../shared/agent-api/mcp-face'
import type { catalogDescribe, catalogList } from '../../../shared/agent-api/operations/find-out-what-minimap-can-do'
import { reasonWords } from '../../../shared/agent-api/reason-words'
import { messages } from '../../../shared/i18n/current'
import { callerScope, type OperationHandler } from '../gate'

export interface CatalogHandlerParts {
  catalog: {
    /** Was dieser Aufrufer gerade sieht (`AgentApiGate.available`). */
    available(caller: Caller): OperationCatalog
  }
}

/**
 * Die Beschreibung mit Kennungen statt Namen von MCP-Werkzeugen (`view_show` → `view.show`): Nur eine Kennung nimmt
 * `catalog.describe` an. Übersetzt wird nach dem ganzen Katalog, denn der Text steht fest und verrät keinen Zustand.
 */
const descriptionOf = ({ description }: AgentOperation): string =>
  description.replace(/[a-z]+_[a-z-]+/g, (name) => operationOfTool(AGENT_OPERATIONS, name)?.id ?? name)

const entryOf = (operation: AgentOperation) => ({
  id: operation.id,
  description: descriptionOf(operation),
  kind: operation.kind ?? 'call',
  effect: operation.effect,
  access: operation.access,
  ...traitsOf(operation)
})
type Entry = ReturnType<typeof entryOf>

/** Eine Operation als Text: Kennung, Art, Wirkung, Stufe und die Merkmale, die sie hat, darunter die Beschreibung. */
function textOf(entry: Entry): string {
  const { agentAccess, agentCatalog } = messages()
  const { traits } = agentCatalog
  const words = [
    entry.id,
    agentCatalog.kinds[entry.kind],
    agentCatalog.effects[entry.effect],
    agentAccess.levels[entry.access],
    ...(entry.humanOnly ? [traits.humanOnly] : []),
    ...(entry.mcpTool ? [traits.mcpTool] : []),
    ...(entry.stability === 'stable' ? [traits.stable] : []),
    ...(entry.destructive ? [traits.destructive] : [])
  ]
  return `${words.join(' · ')}\n  ${entry.description}`
}

/** Jeder Grund, den die Operation geben kann, zuerst ihre eigenen, mit seiner Klasse. */
const reasonsOf = (operation: AgentOperation) =>
  Object.fromEntries(
    [...Object.keys(operation.reasons), ...AGENT_API_REASONS].map((reason) => [
      reason,
      reasonClass([operation], reason)
    ])
  )

export function catalogHandlers({ catalog }: CatalogHandlerParts) {
  const list: OperationHandler<typeof catalogList> = {
    scope: callerScope,
    async run({ caller }) {
      const operations = catalog.available(caller).map(entryOf)
      return { ok: true, value: { operations }, text: operations.map(textOf).join('\n') }
    }
  }
  const describe: OperationHandler<typeof catalogDescribe> = {
    scope: callerScope,
    async run({ caller, input }) {
      const operation = findOperation(catalog.available(caller), input.operation)
      if (!operation) return { reason: 'not-found' }
      const entry = entryOf(operation)
      const schemas = publishedSchemasOf(operation)
      const reasons = reasonsOf(operation)
      const words = reasonWords(messages())
      const { fields } = messages().agentCatalog
      const text = [
        textOf(entry),
        ...(['input', 'output', 'snapshot', 'change'] as const).flatMap((field) =>
          schemas[field] ? [`${fields[field]}: ${JSON.stringify(schemas[field])}`] : []
        ),
        `${fields.reasons}: ${Object.keys(reasons)
          .map((reason) => `${words[reason] ?? reason} (${reason})`)
          .join(', ')}`
      ]
      return { ok: true, value: { ...entry, ...schemas, reasons }, text: text.join('\n') }
    }
  }
  return { 'catalog.list': list, 'catalog.describe': describe } as const
}
