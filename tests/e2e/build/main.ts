// E2E-Einstieg: die echten Bausteine aus `hostParts()` wie in src/main/index.ts,
// ersetzt sind nur die Plattform (tests/fakes/platform.ts) und, für den Treiber
// ersetzbar, Dialoge, Shell und Dateiprüfung. Der Direktstart führt nur die Node-Fixture aus.
// Das Profil muss vor app.whenReady() gesetzt sein.
import './profile'
import { resolve } from 'node:path'
import { codexTerminal } from '../../../src/main/adapters/codex/terminal'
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
    directTerminal(settings) {
      // Dieselbe Argumentaufbereitung wie in der App, ohne Suche nach einer echten Installation.
      const shell = platform.shellTerminal()
      const terminal = codexTerminal(
        settings,
        async () => ({ value: shell.file }),
        () => shell.env
      )
      const script = resolve(import.meta.dirname, '../../tests/e2e/fixtures/direct-agent.cjs')
      return {
        ...terminal,
        async launch(cwd, options, prompt) {
          const result = await terminal.launch(cwd, options, prompt)
          if ('reason' in result) return result
          return { value: { ...result.value, args: [script, ...result.value.args] } }
        }
      }
    },
    autopilotQuestions: fakeAutopilotQuestionRuns(fixtureRoot),
    logged: (log) => ({ ...parts.logged(log), ...replaceableSystemHost(log, files) })
  },
  hostShell
)
