/**
 * Einstieg des MCP-Prozesses „minimap-work-contexts“ (M15, Ticket 69): ein eigenes Skript im Build
 * (`?modulePath` in `host.ts`), das ein Terminal-Agent über die Datei aus `--mcp-config` startet.
 * Nur Node, kein Electron. Endet mit seiner Eingabe.
 */
import { runWorkContextServer } from './server-run'

void runWorkContextServer({
  env: process.env,
  stdin: process.stdin,
  stdout: process.stdout,
  pid: process.pid,
  ppid: process.ppid,
  cwd: process.cwd()
}).finally(() => process.exit(0))
