// Ausgangslage für Job 06 „Nebeneinander arbeiten“ (job.md): Nordlicht, dazu Sessions im Hintergrund
// (je Journey mit eigener attachId) und drei Dateien im Projekt. Das nachgebaute `claude attach`
// (tests/e2e/fixtures/terminal-fixture.cjs) schreibt jede Eingabe in `eingabe-<attachId>`; die Shell
// ist `tests/e2e/fixtures/fake-shell.cjs`.
import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sessionTitles } from '../../fixtures/fixtures.mjs'
import { byRole, e2eRoot, find, findAll, inPage, pointer, test, waitUntil } from '../../support/harness.mjs'
import { project } from '../../support/shared.mjs'

const agentsFile = join(e2eRoot, 'agents.json')
const layoutsFile = join(e2eRoot, 'profile', 'layouts.json')
export const settingsFile = join(e2eRoot, 'profile', 'settings.json')
export const libraryFile = join(e2eRoot, 'profile', 'workspace-library.json')

/** Die Dateien des Jobs im Projekt, mit ihrem Inhalt. */
export const second = 'zweite-notiz.md'
export const third = 'dritte-notiz.md'
export const note = 'notiz.txt'
const files = { [second]: 'zwei', [third]: 'drei', [note]: 'notiz' }

/** Die Sessions aus Nordlicht, die im Hintergrund laufen können. */
export const sessions = {
  first: { title: sessionTitles.finished, id: '00000000-0000-4000-8000-000000000003' },
  second: { title: sessionTitles.review, id: '00000000-0000-4000-8000-000000000001' }
}

/** Was in der PTY einer Session ankam, wie es `claude attach` las. */
export const received = (attachId) => readFile(join(e2eRoot, `eingabe-${attachId}`), 'utf8')
/** Was in `layouts.json` für die Umgebung steht. */
export const remembered = async () => {
  const stored = JSON.parse(await readFile(layoutsFile, 'utf8').catch(() => '{}'))
  return Object.entries(stored).find(([key]) => key !== 'version')?.[1]
}
/** Die Inhalte der Felder im gemerkten Baum, in Lesereihenfolge. */
export const panesOf = (node) => (node.kind === 'pane' ? [node.content] : node.children.flatMap(panesOf))
/** Die Shells, die der Hauptprozess für dieses Fenster hält. */
export const keptShells = () => inPage(async () => (await window.minimap.shell.kept()).map(({ shellId }) => shellId))

// Finden. Felder, Kopfzeilen und Terminals haben keinen zugänglichen Namen; die Gründe stehen je Zeile.
export const fileRow = (name) => find(`[role="treeitem"][title="${name}"]`)
export const openTile = (title) => byRole('button', `Session öffnen: ${title}`)
export const fields = () => findAll('section[data-pane]')
// ohne Namen: Das aktive Feld trägt nur eine Klasse und einen Rahmen, keinen Namen.
export const activeField = () => find('section.active[data-pane]')
// ohne Namen: Das Terminal einer Session im Feld hat keinen Namen, nur seine Eingabe.
export const sessionTerminal = (within) => find('.pane:not(.preview)', within)
export const terminalInput = (within) => byRole('textbox', 'Terminal input', sessionTerminal(within))
export const divider = () => byRole('separator', 'Teiler zwischen den Feldern')
/** Die Vorschau über der Randzone, an der das neue Feld entstünde, mit ihrem Text („Rechts öffnen“). */
export const zonePreview = (side) => find(`[data-target="${side}"]`)
export const closeField = (field) => byRole('button', 'Feld schließen', field)
export const openWorkspace = () => byRole('button', 'Workspace öffnen')
// ohne Namen: Die Rückfrage hat keinen festen Titel, nur ihre Frage.
export const askDialog = () => find('dialog.ask-dialog')
/** Der Text der Datei im Feld `field`. */
export const editorIn = (field) => byRole('textbox', 'Text der Datei', field)

/** Die Lage des Hauptbereichs, damit eine Stelle am Rand messbar ist. */
export const contentBox = () =>
  inPage(() => {
    // ohne Namen: Der Inhaltsbereich hat keine Rolle, gemessen wird seine Box in inPage.
    const { x, y, width, height } = document.querySelector('.content').getBoundingClientRect()
    return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) }
  })

/**
 * Beginnt, `source` zu ziehen, und bleibt über `x`, `y` stehen. Loslassen kommt später
 * (`releaseInput`); der Schritt prüft mit `expect`, was über der Stelle erscheint.
 */
export async function dragAndHold(source, x, y) {
  await pointer.moveTo(source)
  await pointer.down()
  await pointer.moveBy(12, 0)
  await pointer.move(Math.round(x), Math.round(y))
}

/** Hält über der Randzone `side` des Hauptbereichs, 80 px vor der Kante, im Streifen des Feldes. */
export async function dragToEdge(source, side) {
  const content = await contentBox()
  const x = side === 'left' ? content.x + 80 : content.x + content.width - 80
  await dragAndHold(source, x, content.y + content.height / 2)
}

/**
 * Hängt die Hooks des Jobs an den umgebenden `describe`: `agents.json` und die Dateien des Jobs
 * nach jeder Journey zurückschreiben, sie am Ende löschen.
 */
export function ausgangslage() {
  let agents
  test.beforeAll(async () => {
    agents = await readFile(agentsFile, 'utf8')
    await writeFiles()
  })
  test.afterEach(async () => {
    await writeFile(agentsFile, agents)
    await writeFiles()
  })
  test.afterAll(async () => {
    await Promise.all(Object.keys(files).map((name) => rm(join(project, name), { force: true })))
  })

  /** Die Sessions laufen für diese Journey im Hintergrund, je Session eine attachId; vor `openProject()`. */
  async function runInBackground(attachIds) {
    const background = Object.entries(attachIds).map(([key, id]) => ({
      sessionId: sessions[key].id,
      id,
      kind: 'background',
      status: 'idle',
      cwd: project,
      startedAt: Date.now()
    }))
    const ids = new Set(background.map(({ sessionId }) => sessionId))
    const others = JSON.parse(agents).filter(({ sessionId }) => !ids.has(sessionId))
    await writeFile(agentsFile, JSON.stringify([...others, ...background]))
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

function writeFiles() {
  return Promise.all(Object.entries(files).map(([name, text]) => writeFile(join(project, name), text)))
}
