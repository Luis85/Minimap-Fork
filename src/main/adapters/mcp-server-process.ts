/**
 * Ein MCP-Prozess „studio“ oder „extensions“ an stdin und stdout dieses Prozesses (Spec-Review P1-9), mit seiner
 * Umgebung aus der Datei für `--mcp-config`. Gestartet vom Server-Modus der App (`src/main/app/mcp-server-mode.ts`).
 */
import type { McpServerKind } from '../../shared/mcp/server-switch'

/** Betreibt den Server dieser Art, bis seine Eingabe endet. */
export async function serveMcpOnProcess(kind: McpServerKind): Promise<void> {
  const io = { env: process.env, stdin: process.stdin, write: (text: string) => void process.stdout.write(text) }
  if (kind === 'studio') {
    const { runStudioServer } = await import('./studio-tool/server-run')
    await runStudioServer({ ...io, pid: process.pid, ppid: process.ppid, cwd: process.cwd() })
  } else {
    const { runExtensionToolsServer } = await import('./extension-tools/server-run')
    await runExtensionToolsServer(io)
  }
}
