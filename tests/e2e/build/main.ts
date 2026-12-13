// E2E-Einstieg: die echten Bausteine aus `hostParts()` wie in src/main/index.ts,
// ersetzt sind nur die Plattform (tests/fakes/platform.ts) und, für den Treiber
// ersetzbar, Dialoge, Shell und Dateiprüfung; dazu bekommt der Treiber den Start ohne Klick.
// Das Profil muss vor app.whenReady() gesetzt sein.
import './profile'
import { compose } from '../../../src/main/app/compose'
import { hostParts, hostShell } from '../../../src/main/app/host-parts'
import { fakeAutopilotQuestionRuns } from '../../fakes/autopilot-questions'
import { fixtureRoot, platform } from '../../fakes/platform'
import { replaceableSystemHost } from '../../fakes/system-host'

const parts = hostParts(platform)
const files = { ...parts.files }
compose(
  {
    ...parts,
    files,
    autopilotQuestions: fakeAutopilotQuestionRuns(fixtureRoot),
    logged: (log) => ({ ...parts.logged(log), ...replaceableSystemHost(log, files) }),
    // Für den Treiber (`host.autopilot`): der Start ohne Klick, bis der Wächter ihn auslöst (always-on-agents/03).
    exposeUnattendedStart: (start) => {
      ;(globalThis as { __minimapUnattendedStart?: typeof start }).__minimapUnattendedStart = start
    }
  },
  hostShell
)
