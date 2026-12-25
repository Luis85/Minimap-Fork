import type { AgentApiHandlerParts } from '@src/main/agent-api'

/** Ein leerer Katalog für `catalog.*` (agenten-zugriff/39), wo ein Test ihn nicht fragt. */
export const noCatalog: AgentApiHandlerParts['catalog'] = { available: () => [] }
