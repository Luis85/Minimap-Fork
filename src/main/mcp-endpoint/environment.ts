/**
 * Die Variablen des MCP-Endpunkts für alles, was Minimap startet (mcp-server/03, Q9): Terminals, Shells, Start- und
 * Session-Terminals gehen über den PTY-Port (`withEnvironment`); Turns ohne Terminal (`claude -p`, Hintergrund-Sessions)
 * über die Plattform (`withAgentEnvironment`), Codex und Gemini CLI über ihre Adapter mit derselben Quelle. Der
 * Projekteintrag liest daraus `${MINIMAP_MCP_TOKEN}` und `${MINIMAP_MCP_PORT}`. Programm und Argumente bleiben, wie sie
 * sind: Eigene Sessions behalten `--mcp-config` und `--strict-mcp-config` über stdio (Q6).
 */
import type { ClaudeProcess } from '../ports/claude-cli'
import type { PtyPort } from '../ports/pty'

/** Die Variablen, bei jedem Start neu gefragt (etwa nach „Token erneuern“); leer, solange kein Token gelesen ist. */
export type EndpointVariables = () => Readonly<Record<string, string>>

/** Ohne Endpunkt: keine Variablen. */
export const noEndpointVariables: EndpointVariables = () => ({})

/** Der PTY-Port, dessen `spawn` die Variablen bei jedem Start neu fragt und über gleichnamige legt. */
export function withEnvironment(pty: PtyPort, variables: EndpointVariables): PtyPort {
  return { ...pty, spawn: (request) => pty.spawn({ ...request, env: { ...request.env, ...variables() } }) }
}

/** Die Plattform, deren `runClaude` und `printClaude` die Variablen bei jedem Start über gleichnamige legen. */
export function withAgentEnvironment<P extends Pick<ClaudeProcess, 'runClaude' | 'printClaude'>>(
  platform: P,
  variables: EndpointVariables
): P {
  const { runClaude, printClaude } = platform
  return {
    ...platform,
    runClaude: (args, options) =>
      runClaude.call(platform, args, { ...options, env: { ...options?.env, ...variables() } }),
    ...(printClaude && {
      printClaude: (args, options, stdout) =>
        printClaude.call(platform, args, { ...options, env: { ...options.env, ...variables() } }, stdout)
    })
  }
}
