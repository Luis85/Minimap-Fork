/**
 * Port „Server je Terminal-Session“ (agenten-zugriff/27, ADR 0047): der Server `minimap` für Sessions, die Minimap mit
 * `claude --bg` startet, als eigene Datei für `--mcp-config`. Er kommt nur dazu: kein `--strict-mcp-config`, keine
 * Werkzeugliste. Umgesetzt in `src/main/agent-api/session-server-files.ts`.
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'

/** Ein erster Start mit seiner Datei; danach `bind` mit der Session oder `cancel`. */
interface SessionServerStart {
  config: AbsolutePath
  bind(session: SessionId): void
  cancel(): void
}

export interface SessionServerFiles {
  /** `undefined`, wenn der Ordner die Agenten-API nicht bekommt; der Start geht dann ohne Server. Wirft nie. */
  start(cwd: AbsolutePath): Promise<SessionServerStart | undefined>
  /** Vor jedem Wecken: dieselbe Datei mit neuem Token oder ohne Server; eine Session ohne Datei bleibt. Wirft nie. */
  wake(session: SessionId): Promise<void>
}
