// Ausgangslage für Job 03 „Mit einer Session arbeiten“ (job.md): Nordlicht und dazu Sessions im
// Hintergrund, je Journey mit eigener attachId. Das nachgebaute `claude attach`
// (tests/e2e/fixtures/terminal-fixture.cjs) schreibt jede Eingabe in `eingabe-<attachId>`; der Anfang
// der attachId wählt sein Verhalten (`scheitert…`, `kaputt…`, `echt…`, `maus…`, sonst ein Prompt).
// Wie in Job 05 (`jobs/05-agenten-kontext-geben/ausgangslage.mjs`), dazu Zwischenablage und Ansicht.
import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sessionTitles } from '../../fixtures/fixtures.mjs'
import { byRole, e2eRoot, find, findAll, inPage, test, waitUntil } from '../../support/harness.mjs'
import { host } from '../../support/driver.mjs'
import { project } from '../../support/shared.mjs'

const agentsFile = join(e2eRoot, 'agents.json')
/** Die beendete Session aus Nordlicht (`seedFixtures`); sie läuft je Journey im Hintergrund. */
export const sessionTitle = sessionTitles.finished
export const sessionId = '00000000-0000-4000-8000-000000000003'

/** Was in der PTY der Session ankam, wie es `claude attach` las. */
export const received = (attachId) => readFile(join(e2eRoot, `eingabe-${attachId}`), 'utf8')
/** Ob das nachgebaute `attach` gerade läuft: Es legt die Mitschrift bei jedem Start neu an. */
export const attachRunning = (attachId) =>
  received(attachId).then(
    () => true,
    () => false
  )
/** Löscht die Mitschrift; so zeigt der nächste Start von `attach` sich, und `kaputt…` endet. */
export const forgetReceived = (attachId) => rm(join(e2eRoot, `eingabe-${attachId}`), { force: true })

/** Text als Eingefügtes (Bracketed Paste), wie das Terminal es schickt. */
export const pasted = (text) => `\x1b[200~${text}\x1b[201~`

/** Die Kachel einer Session im Raster, am Knopf mit ihrem Namen erkannt. */
export const tileOf = (title) => findAll('article').filter({ has: openTile(title) })
/** Der Knopf, der die Kachel öffnet. */
export const openTile = (title) => byRole('button', `Session öffnen: ${title}`)
// ohne Namen: Das Feld der Session im Vollbild hat keinen zugänglichen Namen, nur ihr Terminal.
export const sessionPane = () => find('.pane:not(.preview)')
export const terminalInput = () => byRole('textbox', 'Terminal input', sessionPane())
/** Die Schritte des Aufbaus über dem Terminal, bis das erste Bild steht. */
export const startSteps = () => byRole('list', 'Aufbau der Session')

/**
 * Spalten und Zeilen des Terminals im Vollbild (`title` fehlt) oder in der Kachel der Session `title`.
 * @returns {Promise<{ cols: number, rows: number } | null>}
 */
export const terminalSize = (title) =>
  inPage((title) => {
    const root = title
      ? [...document.querySelectorAll('article')].find((tile) =>
          tile.querySelector(`[aria-label="Session öffnen: ${title}"]`)
        )
      : // ohne Namen: Der Rahmen des Vollbild-Terminals hat keinen Namen.
        document.querySelector('.fullscreen:not(.hidden) .terminal-frame')
    // ohne Namen: Der Puffer von xterm hängt an einem Element ohne Namen.
    const terminal = root?.querySelector('.host')?.minimapTerminal
    return terminal ? { cols: terminal.cols, rows: terminal.rows } : null
  }, title ?? null)

/** Der Puffer des Terminals im Vollbild (`title` fehlt) oder in der Kachel der Session `title`, als Text. */
export const terminalText = (title) =>
  inPage((title) => {
    const root = title
      ? [...document.querySelectorAll('article')].find((tile) =>
          tile.querySelector(`[aria-label="Session öffnen: ${title}"]`)
        )
      : // ohne Namen: Der Rahmen des Vollbild-Terminals hat keinen Namen.
        document.querySelector('.fullscreen:not(.hidden) .terminal-frame')
    // ohne Namen: Der Puffer von xterm hängt an einem Element ohne Namen.
    const buffer = root?.querySelector('.host')?.minimapTerminal?.buffer.active
    if (!buffer) return ''
    const lines = []
    for (let row = 0; row < buffer.length; row += 1) lines.push(buffer.getLine(row)?.translateToString(true) ?? '')
    return lines.join('\n')
  }, title ?? null)

/**
 * Hängt die Hooks des Jobs an den umgebenden `describe`: `agents.json` lesen und nach jeder Journey
 * zurückschreiben, dazu auf Wunsch die Zwischenablage; die Ansicht (`host.viewport`) immer.
 */
export function ausgangslage({ clipboard = false } = {}) {
  let agents
  let clipboardBefore
  test.beforeAll(async () => {
    agents = await readFile(agentsFile, 'utf8')
  })
  test.beforeEach(async () => {
    if (clipboard) clipboardBefore = await host.clipboard.read()
  })
  test.afterEach(async () => {
    await writeFile(agentsFile, agents)
    if (clipboard) await host.clipboard.write(clipboardBefore)
    await host.viewport.clear()
  })

  /** Sessions laufen für diese Journey im Hintergrund; vor `openProject()` aufrufen. */
  async function runInBackground(...running) {
    const entries = running.map((one) => {
      const { attachId, id = sessionId, name } = typeof one === 'string' ? { attachId: one } : one
      return {
        sessionId: id,
        id: attachId,
        name,
        kind: 'background',
        status: 'idle',
        cwd: project,
        startedAt: Date.now()
      }
    })
    await writeFile(agentsFile, JSON.stringify([...JSON.parse(agents), ...entries]))
  }

  /** Sobald es die Mitschrift gibt, läuft das nachgebaute `attach`. */
  const attachStarted = (attachId) =>
    waitUntil(() => attachRunning(attachId), { timeoutMsg: `Das nachgebaute attach für ${attachId} startete nicht.` })

  return { runInBackground, attachStarted }
}
