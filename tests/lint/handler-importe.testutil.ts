// Der kleine Baum und die Dateinamen für die Proben der Regel zum Tor (`./handler-importe.ts`, agenten-zugriff/50).
import { API, API_INDEX, EXCEPTIONS, handlerImports, REGISTER } from './handler-importe'

export const INTERACTIONS = 'src/main/ipc/plugins/interactions/'

/** Ein kleiner Baum mit beiden Orten der Handler; die Proben stehen als weitere Dateien darin oder ersetzen eine. */
const TREE: Readonly<Record<string, string>> = {
  [API_INDEX]:
    "export { agentApiHandlers, type AgentApiHandlerParts } from './handlers'\nexport { tokensFromEnvironment } from './callers'",
  [REGISTER]: "import { viewHandlers } from './view/handlers'\nexport const agentApiHandlers = () => viewHandlers()",
  [`${API}callers.ts`]: 'export const tokensFromEnvironment = () => ({})',
  [`${API}view/handlers.ts`]: 'export const viewHandlers = () => ({})',
  [`${INTERACTIONS}operations.ts`]:
    "import type { OperationHandlers } from '../../../agent-api'\nexport const interactionHandlers = (): OperationHandlers => ({})\nexport const interactionsOn = {}",
  [`${INTERACTIONS}parts.ts`]: '// Kein `OperationHandler`, nur im Kommentar.\nexport const parts = {}'
}
export const check = (file: string, text: string, exceptions = EXCEPTIONS) =>
  handlerImports(new Map(Object.entries({ ...TREE, [file]: text })), exceptions)
/** Wie `check`, mit einer weiteren Datei im Baum. */
export const checkWith = (more: Readonly<Record<string, string>>, file: string, text: string) =>
  handlerImports(new Map(Object.entries({ ...TREE, ...more, [file]: text })))

export const ROUTE = 'src/main/ipc/routes/probe.ts'
export const CLI = 'src/main/app/minimap-cli.ts'
export const DOOR = `${API}door.ts`
export const ADAPTER = 'src/main/adapters/agent-api-stdio/probe.ts'
export const MAIN_PART = `${INTERACTIONS}index.ts`
export const VIEW = `${API}view/handlers.ts`
export const OPERATIONS = `${INTERACTIONS}operations.ts`
/** Ein Haupt-Teil mit Operationen. */
export const PART =
  "import { defineMainPlugin } from '../define'\nexport const main = defineMainPlugin(data, { operations })"
