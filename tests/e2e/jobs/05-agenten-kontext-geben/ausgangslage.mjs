// Ausgangslage für Job 05 „Agenten Kontext geben“ (job.md): Nordlicht und dazu die beendete Session
// „Startseite entwerfen“ als Session im Hintergrund, je Journey mit eigener attachId. Das nachgebaute
// `claude attach` (tests/e2e/fixtures/terminal-fixture.cjs) schreibt jede Eingabe in `eingabe-<attachId>`.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { e2eRoot, test, waitUntil } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { project } from '../../support/shared.mjs'

const agentsFile = join(e2eRoot, 'agents.json')
/** Die beendete Session aus Nordlicht (`seedFixtures`). */
export const sessionTitle = 'Startseite entwerfen'
const sessionId = '00000000-0000-4000-8000-000000000003'

/** Was in der PTY der Session ankam, wie es `claude attach` las. */
export const received = (attachId) => readFile(join(e2eRoot, `eingabe-${attachId}`), 'utf8')

/** `@pfad ` als Eingefügtes (Bracketed Paste), wie das Terminal es schickt. */
export const pasted = (text) => `\x1b[200~${text}\x1b[201~`

/**
 * Hängt die Hooks des Jobs an den umgebenden `describe`: `agents.json` lesen und nach jeder Journey
 * zurückschreiben. Den Rahmen `nordlicht()` braucht es dazu nicht, aber er schreibt sie auch zurück.
 */
export function ausgangslage({ clipboard = false } = {}) {
  let agents
  let clipboardBefore
  test.beforeAll(async () => {
    agents = await readFile(agentsFile, 'utf8')
  })
  if (clipboard) {
    test.beforeEach(async () => {
      clipboardBefore = await host.clipboard.read()
    })
  }
  test.afterEach(async () => {
    await writeFile(agentsFile, agents)
    if (clipboard) await host.clipboard.write(clipboardBefore)
  })

  /** Die Session läuft für diese Journey im Hintergrund; vor `openProject()` aufrufen. */
  async function runInBackground(attachId) {
    const agent = { sessionId, id: attachId, kind: 'background', status: 'idle', cwd: project, startedAt: Date.now() }
    await writeFile(agentsFile, JSON.stringify([...JSON.parse(agents), agent]))
  }

  /** Sobald es die Mitschrift gibt, läuft das nachgebaute `attach`. */
  const attachStarted = (attachId) =>
    waitUntil(
      () =>
        received(attachId).then(
          () => true,
          () => false
        ),
      { timeoutMsg: `Das nachgebaute attach für ${attachId} startete nicht.` }
    )

  return { runInBackground, attachStarted }
}
