// Was hier bleibt, gehört zu Job 03 „Mit einer Session arbeiten“ und zieht mit technik/209 um. Die
// Fälle zum Übergeben von Dateien (Job 05) stehen seit technik/206 unter tests/e2e/jobs/05-agenten-kontext-geben/.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  Key,
  expect,
  find,
  holdKey,
  inPage,
  keys,
  pause,
  pointer,
  releaseKey,
  test,
  waitUntil,
  e2eRoot
} from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { project, isWindows } from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

nordlicht(({ openProject }) => {
  test.describe('Datei aufs Terminal ziehen', () => {
    const agentsFile = join(e2eRoot, 'agents.json')
    const received = (attachId) => readFile(join(e2eRoot, `eingabe-${attachId}`), 'utf8')
    const terminal = () => find('.pane:not(.preview)')
    const tile = () => find('article.has-live')
    let agents

    /** Die beendete Session läuft für diesen Fall im Hintergrund. */
    async function runInBackground(attachId) {
      const agent = {
        sessionId: '00000000-0000-4000-8000-000000000003',
        id: attachId,
        kind: 'background',
        status: 'idle',
        cwd: project,
        startedAt: Date.now()
      }
      await writeFile(agentsFile, JSON.stringify([...JSON.parse(agents), agent]))
    }

    /** Sobald es die Datei gibt, läuft das nachgebaute `attach`. */
    const attachStarted = (attachId) =>
      waitUntil(() =>
        received(attachId).then(
          () => true,
          () => false
        )
      )

    test.beforeAll(async () => {
      agents = await readFile(agentsFile, 'utf8')
    })

    test.afterAll(async () => {
      await writeFile(agentsFile, agents)
    })

    // Unter macOS fügt Cmd+V über das Menü ein, dort bleibt alles wie es war.
    ;(isWindows ? test : test.skip)(
      'fügt mit Strg+V Text ein und macht mit Umschalt+Enter eine neue Zeile',
      async () => {
        await runInBackground('tasten03')
        await openProject()
        await tile().click()
        await expect(terminal()).toBeVisible()
        await attachStarted('tasten03')
        const before = await host.clipboard.read()
        try {
          await host.clipboard.write('aus der Ablage')
          await waitUntil(() => inPage(() => document.activeElement.className === 'xterm-helper-textarea'))
          await keys(Key.Ctrl, 'v')
          const pasted = '\x1b[200~aus der Ablage\x1b[201~'
          await waitUntil(async () => (await received('tasten03')) === pasted, {
            timeoutMsg: 'Strg+V hat den Text nicht als Eingefügtes geschickt.'
          })
          await keys(Key.Shift, Key.Enter)
          await waitUntil(async () => (await received('tasten03')) === `${pasted}\n`, {
            timeoutMsg: 'Umschalt+Enter hat keine neue Zeile geschickt.'
          })
        } finally {
          await host.clipboard.write(before)
        }
      }
    )

    // Claude Code fügt im Mausmodus bei einem gemeldeten Rechtsklick selbst ein: Das gäbe es doppelt.
    ;(isWindows ? test : test.skip)(
      'fügt mit Rechtsklick einmal ein und meldet die rechte Taste nicht im Mausmodus (T14)',
      async () => {
        await runInBackground('maus09')
        await openProject()
        await tile().click()
        await expect(terminal()).toBeVisible()
        await attachStarted('maus09')
        await waitUntil(() =>
          inPage(() => !!document.querySelector('.fullscreen:not(.hidden) .xterm.enable-mouse-events'))
        )
        const before = await host.clipboard.read()
        try {
          await host.clipboard.write('rechts')
          await waitUntil(() => inPage(() => !document.querySelector('.start-steps')))
          await find('.pane:not(.preview) .host').click({ button: 'right' })
          // Bewegungen ohne Taste (SGR: Bit 32 und Taste 3, mit Umschalt usw.) darf claude sehen, Tasten nicht.
          const withoutMoves = async () =>
            (await received('maus09'))
              // oxlint-disable-next-line no-control-regex -- Mausmeldungen sind Steuerfolgen.
              .replace(/\x1b\[<(\d+);\d+;\d+M/g, (report, code) => ((code & 35) === 35 ? '' : report))
          await waitUntil(async () => (await withoutMoves()).includes('rechts'))
          // Etwas Zeit für eine verspätete Meldung der Maus.
          await pause(300)
          expect(await withoutMoves()).toBe('\x1b[200~rechts\x1b[201~')

          // Umschalt+Ziehen markiert „Farbe“. Danach geht die Maus weiter, wie zum Rechtsklick.
          const row = await inPage(() => {
            const rect = document.querySelector('.pane:not(.preview) .xterm-rows > div > span').getBoundingClientRect()
            return {
              x: Math.round(rect.left + 2),
              right: Math.round(rect.right - 2),
              y: Math.round(rect.top + rect.height / 2)
            }
          })
          // Früher zwei parallele Ketten (Taste und Maus); hier in zeitlicher Reihenfolge:
          // Umschalt ist von der ersten Mausbewegung bis nach dem Loslassen gedrückt.
          await holdKey(Key.Shift)
          await pointer.move(row.x, row.y)
          await pointer.down({ button: 0 })
          await pointer.move(row.right, row.y, { duration: 100 })
          await pointer.up({ button: 0 })
          await pause(10)
          await releaseKey(Key.Shift)
          await pointer.move(row.right + 40, row.y + 30, { duration: 100 })
          await pointer.move(row.right + 40, row.y + 30)
          await pointer.down({ button: 2 })
          await pointer.up({ button: 2 })
          await waitUntil(async () => (await host.clipboard.read()) === 'Farbe', {
            timeoutMsg: 'Nach dem Bewegen der Maus kopierte der Rechtsklick die Markierung nicht.'
          })
          await pause(300)
          expect(await withoutMoves()).toBe('\x1b[200~rechts\x1b[201~')
        } finally {
          await host.clipboard.write(before)
        }
      }
    )
  })
})
