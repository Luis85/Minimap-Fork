/**
 * Einstieg des MCP-Prozesses „extensions“ (erweiterungen/17): ein eigenes Skript im Build (`?modulePath` in
 * `host.ts`), das `claude` über die Datei aus `--mcp-config` startet. Nur Node, kein Electron. Endet mit seiner Eingabe.
 */
import { runExtensionToolsServer } from './server-run'

void runExtensionToolsServer({
  env: process.env,
  stdin: process.stdin,
  write: (text) => process.stdout.write(text),
  execPath: process.execPath
}).finally(() => process.exit(0))
