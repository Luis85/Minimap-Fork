/**
 * Die Variablen des MCP-Endpunkts für alles, was Minimap in einer PTY startet (mcp-server/03, Q9): Terminals,
 * Shells, Start- und Session-Terminals gehen alle über den PTY-Port. Der Projekteintrag liest daraus
 * `${MINIMAP_MCP_TOKEN}` und `${MINIMAP_MCP_PORT}`. Programm und Argumente bleiben, wie sie sind: Eigene Sessions
 * behalten `--mcp-config` und `--strict-mcp-config` über stdio (Q6).
 */
import type { PtyPort } from '../ports/pty'

/** Der PTY-Port, dessen `spawn` die Variablen bei jedem Start neu fragt und über gleichnamige legt. */
export function withEnvironment(pty: PtyPort, variables: () => Readonly<Record<string, string>>): PtyPort {
  return { ...pty, spawn: (request) => pty.spawn({ ...request, env: { ...request.env, ...variables() } }) }
}
