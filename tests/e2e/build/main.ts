// E2E-Einstieg: die echten Bausteine aus `hostParts()` wie in src/main/index.ts,
// ersetzt sind die Plattform einschließlich des lokalen MCP-Befehls (tests/fakes/platform.ts) und, für den Treiber
// ersetzbar, Dialoge, Shell und Dateiprüfung. Das Profil muss vor app.whenReady() gesetzt sein.
import './profile'
import { resolve } from 'node:path'
import { claudeTurns } from '../../../src/main/adapters/claude-provider/turns'
import { claudeTurnSettings } from '../../../src/main/adapters/claude-provider/turn-settings'
import { compose } from '../../../src/main/app/compose'
import { hostParts, hostShell } from '../../../src/main/app/host-parts'
import { fakeAutopilotQuestionRuns } from '../../fakes/autopilot-questions'
import { fixtureRoot, platform } from '../../fakes/platform'
import { replaceableSystemHost } from '../../fakes/system-host'

const parts = hostParts(platform)
const files = { ...parts.files }
// Die Fake-CLI liest den Startauftrag im Prozess. Nur der Pfad des im Paket
// enthaltenen Servers ist ersetzt. Alle anderen Prüfungen bleiben aktiv.
if (!platform.printClaude) throw new Error('Ersatz für Claude fehlt')
const turns = claudeTurns(platform.printClaude.bind(platform), {
  ...claudeTurnSettings(platform),
  inboxCommand: async () => resolve(import.meta.dirname, '../../tests/e2e/fixtures/fake-minimap-inbox.cjs')
})
compose(
  {
    ...parts,
    files,
    autopilotQuestions: fakeAutopilotQuestionRuns(fixtureRoot),
    logged: (log) => {
      const services = parts.logged(log)
      return { ...services, ...replaceableSystemHost(log, files), agentProvider: { ...services.agentProvider, turns } }
    }
  },
  hostShell
)
