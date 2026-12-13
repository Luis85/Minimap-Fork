#!/usr/bin/env node
// Das Ersatzprogramm darf im isolierten Druckmodus nie einen MCP-Prozess starten.
process.stderr.write('Unerwarteter Prozessstart im Ersatzbetrieb.\n')
process.exitCode = 1
