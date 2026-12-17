/**
 * Einstieg des MCP-Prozesses `minimap-interactions` (agent-driven-interactions/02):
 * ein eigenes Skript im Build (`?modulePath` in `host.ts`), das `claude` über
 * die Datei aus `--mcp-config` startet. Nur Node, kein Electron. Endet, wenn
 * `claude` stdin schließt.
 */
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { runInteractionsServer } from './server-run'

void runInteractionsServer({
  env: process.env,
  transport: new StdioServerTransport(),
  input: process.stdin,
  pid: process.pid,
  ppid: process.ppid,
  cwd: process.cwd()
}).finally(() => process.exit(0))
