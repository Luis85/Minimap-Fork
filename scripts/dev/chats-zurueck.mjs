// npm run chats:zurueck -- <Ordner der App-Daten> [--einspielen]
// Schreibt die Chats in die gemeinsame Datei zurück, die eine ältere App liest (remote-control/375). Ohne `--einspielen`
// zählt der Befehl nur. Exit 0 ohne Fehler, 1 wenn es nicht geht, 2 bei falschem Aufruf.
import { join } from 'node:path'
import { runBundled } from '../lib/bundled-command.mjs'

await runBundled(join(import.meta.dirname, 'chats-zurueck-command.ts'), 'runChatsBack')
