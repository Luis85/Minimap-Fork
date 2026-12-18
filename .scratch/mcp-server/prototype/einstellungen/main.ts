// Clickdummy mcp-server/02: Einstellungsgruppe „MCP-Server“ mit Endpunkt, Server, Im Projekt und Ohne laufende App
// (stdio). `npm run clickdummy -- mcp-server/einstellungen`, statisch `npm run clickdummy:build -- mcp-server/einstellungen`.
// Zustände und Randfälle in zustaende.ts, Hash-Links im README. Komponenten nur über `root`, siehe scripts/clickdummy/kit.ts.
import { mountClickdummy } from '@clickdummy/kit'
import { contract } from '@src/shared/contract'
import { edgeCases, hint, states } from './zustaende'

await mountClickdummy({
  root: () => import('./Einstellungen.vue'),
  // Die echte Fläche der Inbox (InboxConnections.vue) liest ihre Konfiguration und die Zugriffe über den Transport.
  data: (sample) => {
    sample.answer(contract.inboxAccess.configuration, ({ verify }) => ({
      value: {
        configuration: JSON.stringify(
          {
            mcpServers: {
              'minimap-inbox': {
                command: '/Applications/Minimap.app/Contents/Resources/inbox',
                args: ['--environment', '/Users/lea/code/nordlicht']
              }
            }
          },
          null,
          2
        ),
        environment: '/Users/lea/code/nordlicht',
        version: 2,
        installed: true,
        verified: verify
      }
    }))
    sample.answer(contract.inboxAccess.list, () => ({ value: { grants: [], trust: 'approval' } }))
  },
  // Die Lastdaten (zwölf Clients, 200 Aufrufe je Server) wählt der Entwurf selbst über `load` (daten.ts): Es gibt
  // noch keinen Vertrag für den Endpunkt. Die leere Funktion schaltet den Schalter im Panel frei.
  loadData: () => {},
  states,
  edgeCases,
  hint,
  host: 'darwin',
  language: 'de'
})
