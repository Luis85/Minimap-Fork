// E2E-Einstieg: die echten Bausteine aus `hostParts()` wie in src/main/index.ts,
// mit der Testplattform und gebündelter Ausgabe bei frühem Ende in E2E 07.
// Dialoge, Shell und Dateiprüfung kann der Treiber ersetzen. Das Profil muss vor app.whenReady() gesetzt sein.
import './profile'
import { compose } from '../../../src/main/app/compose'
import { hostParts, hostShell } from '../../../src/main/app/host-parts'
import { fakeAutopilotQuestionRuns } from '../../fakes/autopilot-questions'
import { fixtureRoot, platform, terminalFixture } from '../../fakes/platform'
import { withEarlyAttachFailures } from '../../fakes/pty'
import { replaceableSystemHost } from '../../fakes/system-host'

const parts = hostParts(platform)
const files = { ...parts.files }
compose(
  {
    ...parts,
    files,
    pty: (log, appFiles) => withEarlyAttachFailures(parts.pty(log, appFiles), terminalFixture),
    autopilotQuestions: fakeAutopilotQuestionRuns(fixtureRoot),
    logged: (log) => ({ ...parts.logged(log), ...replaceableSystemHost(log, files) })
  },
  hostShell
)
