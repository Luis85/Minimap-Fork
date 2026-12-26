/**
 * Die Werkzeuge des Servers `minimap`, wie ein eigener Lauf sie bekommen kann (agenten-zugriff/27): jede
 * Operation des Katalogs, die ein MCP-Werkzeug ist (`isMcpTool`), und die zwei festen (`./fixed-tools.ts`,
 * agenten-zugriff/41). Welche davon gerade offen sind, ändert sich im Lauf (eine Erweiterung geht an, `list_changed`);
 * darum zählt für die Prüfung beim Start der ganze Katalog, nicht der Augenblick. Ob ein Aufruf gilt, entscheidet das
 * Tor.
 */
import { AGENT_OPERATIONS } from './catalog'
import { servedTools, shownTool } from './fixed-tools'
import { SESSION_SERVER_PREFIX } from './session-server'

const TOOLS: ReadonlySet<string> = new Set(servedTools(AGENT_OPERATIONS).map(({ name }) => name))

/** Ist das ein Werkzeug des Servers, so wie er selbst es nennt (`view_show`)? */
export const isOperationTool = (name: string): boolean => TOOLS.has(name)

/** Bietet der Server `minimap` ein Werkzeug dieses Namens an, so wie Claude Code es nennt? */
export const isSessionServerTool = (name: string): boolean =>
  name.startsWith(SESSION_SERVER_PREFIX) && isOperationTool(name.slice(SESSION_SERVER_PREFIX.length))

/**
 * Wie ein Aufruf in Verlauf und Aktivitäten heißt: Ruft das feste Werkzeug eine Operation, steht dort sie
 * (`mcp__minimap__view_show`), sonst der Name selbst. Aus der Eingabe kommt nur eine Kennung des Katalogs.
 */
export const shownToolName = (name: string, input: unknown): string =>
  name.startsWith(SESSION_SERVER_PREFIX)
    ? SESSION_SERVER_PREFIX + shownTool(AGENT_OPERATIONS, name.slice(SESSION_SERVER_PREFIX.length), input)
    : name
