/**
 * Dateien für `--mcp-config` zum ersten Start einer Session, die Minimap startet: das
 * Studio-Werkzeug (design-studio/24), der Werkzeugsatz „extensions“ (erweiterungen/17, Q35), der
 * Arbeitsstand-Zugang über lokales MCP (M15, Ticket 69) und der Server `minimap-interactions` (Q96). Alle gibt es nur
 * bei diesem ersten Start;
 * danach `bind` mit der Session oder `cancel`. Eine laufende Session bekommt keines, und keine
 * Konfiguration von Claude Code ändert sich.
 */
import { DEFAULT_PROVIDER_ID } from '../../shared/agent-provider'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { ExtensionToolsStart } from '../../shared/extension-tools/tools'
import type { StartInput } from '../ports/claude-cli'
import type { InteractionSessions } from '../ports/interaction-launch'

/** Eine Datei für `--mcp-config` zu einem ersten Start, danach `bind` mit der Session oder `cancel`. */
type ToolStart = { config: string; bind(session: SessionId): void; cancel(): void }

export interface StartToolParts {
  /**
   * Das Studio-Werkzeug (design-studio/24): Für einen Start aus dem Studio die Datei. Fehlt es oder
   * gibt es nichts, bleibt die Session auf dem Dateiweg.
   */
  studioTool?: { start(environment: AbsolutePath, root: AbsolutePath): Promise<ToolStart | undefined> } | undefined
  /**
   * Der Werkzeugsatz „extensions“ (erweiterungen/17): Nur ein Start mit `extension` (Vorlage „Neue Erweiterung“ oder
   * Freigabe des Nutzers) bekommt die Datei für `--mcp-config`; jede andere Session bleibt ohne den Server.
   */
  extensionTools?: ExtensionToolsStart | undefined
  /** Der Arbeitsstand-Zugang (Ticket 69): Wählt der Nutzer ihn beim Start, die Datei; sonst startet die Session ohne. */
  workContextMcp?: { start(environment: AbsolutePath, cwd: AbsolutePath): Promise<ToolStart | undefined> } | undefined
  /**
   * Der Server `minimap-interactions` (Q96): Ein Claude-Start im Terminal oder Hintergrund bekommt seine Datei, wenn die
   * Interaktionen für die Umgebung des Arbeitsordners an sind; Studio und Erweiterung bleiben bei ihrem eigenen Server.
   */
  interactionsTool?: Pick<InteractionSessions, 'start'> | undefined
}

/**
 * Die Dateien eines Starts: `mcpConfig` für das Studio, `extensionToolsConfig` für „extensions“,
 * `workContextConfig` für die Arbeitsstände, `interactionsConfig` für `minimap-interactions`.
 */
export interface StartTools {
  configs: Pick<StartInput, 'mcpConfig' | 'extensionToolsConfig' | 'workContextConfig' | 'interactionsConfig'>
  bind(session: SessionId): void
  cancel(): void
}

/**
 * Ob ein Start den Arbeitsstand-Zugang bekommt: gewählt, Claude im Terminal, nicht aus dem Studio und
 * nicht beim Bau einer Erweiterung (beide starten nur mit ihrem eigenen Server, `--strict-mcp-config`).
 */
const withWorkContexts = (input: StartInput, direct: boolean) => !!input.workContexts && withOwnServers(input, direct)

/** Claude im Terminal, nicht aus dem Studio und nicht beim Bau einer Erweiterung: Die Session darf weitere Server haben. */
const withOwnServers = (input: StartInput, direct: boolean) =>
  !input.studio && !input.extension && !direct && (input.providerId ?? DEFAULT_PROVIDER_ID) === DEFAULT_PROVIDER_ID

/** Der Werkzeugsatz „extensions“: nur für eine Session, die eine Erweiterung baut, nie zusammen mit dem Studio. */
async function extensionToolsFor(
  tools: ExtensionToolsStart | undefined,
  environment: AbsolutePath,
  input: Pick<StartInput, 'studio' | 'extension'>
): Promise<string | undefined> {
  if (input.studio || !input.extension || !tools) return undefined
  return (await tools.start(environment, input.extension))?.config
}

export async function startTools(
  parts: StartToolParts,
  place: { environment: AbsolutePath; root: AbsolutePath; cwd: AbsolutePath; direct: boolean },
  input: StartInput
): Promise<StartTools> {
  const tool = input.studio ? await parts.studioTool?.start(place.environment, place.root) : undefined
  const extensionToolsConfig = await extensionToolsFor(parts.extensionTools, place.environment, input)
  const access = withWorkContexts(input, place.direct)
    ? await parts.workContextMcp?.start(place.environment, place.cwd)
    : undefined
  const interactions = withOwnServers(input, place.direct) ? await parts.interactionsTool?.start(place.cwd) : undefined
  return {
    configs: {
      ...(tool && { mcpConfig: tool.config }),
      ...(extensionToolsConfig && { extensionToolsConfig }),
      ...(access && { workContextConfig: access.config }),
      ...(interactions && { interactionsConfig: interactions.config })
    },
    bind(session) {
      tool?.bind(session)
      access?.bind(session)
      interactions?.bind(session)
    },
    cancel() {
      tool?.cancel()
      access?.cancel()
      interactions?.cancel()
    }
  }
}
