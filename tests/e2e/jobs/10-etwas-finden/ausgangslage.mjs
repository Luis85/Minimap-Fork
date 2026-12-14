// Ausgangslage für Job 10 „Etwas finden“ (job.md): Nordlicht und dazu, je Journey, Dateien, ein Ticket,
// ein Chat oder eine Session im Hintergrund. `afterEach` stellt alles zurück, auch nach einem Abbruch.
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Key, byRole, e2eRoot, exists, expect, keys, test, waitUntil } from '../../support/harness.mjs'
import { project } from '../../support/shared.mjs'

const agentsFile = join(e2eRoot, 'agents.json')
const inProject = (path) => join(project, ...path.split('/'))

/** Der Chat „Projektübergabe“ aus `fixtures/agent-inbox`. */
export const chatTitle = 'Projektübergabe'
export const chatId = 'c7214167-1c9a-4203-8f5c-f945d169af2d'
const chatFixture = fileURLToPath(new URL(`../../../../fixtures/agent-inbox/${chatId}`, import.meta.url))
const chatFolder = `.minimap/chats/${chatId}`

/** Die beendete Session aus Nordlicht (`seedFixtures`), die eine Journey im Hintergrund laufen lässt. */
export const sessionTitle = 'Startseite entwerfen'
const sessionId = '00000000-0000-4000-8000-000000000003'

/** Was in der PTY der Session ankam, wie es das nachgebaute `claude attach` las. */
export const received = (attachId) => readFile(join(e2eRoot, `eingabe-${attachId}`), 'utf8')

// Die Suche und ihre Teile, wie der Nutzer sie sieht. Die Reiter „Dateien“ und „Sessions“ gibt es
// auch in der Seitenleiste: Alles der Suche steht darum im Dialog.
export const searchDialog = () => byRole('dialog', 'Suche')
export const searchField = () => byRole('combobox', 'Suchen', searchDialog())
export const searchTab = (name) => byRole('tab', name, searchDialog())
/** Ein Treffer, am Anfang seines Namens erkannt (dahinter stehen Ordner oder Zustand). */
export const hit = (start) => byRole('option', start, searchDialog())
/** Der markierte Treffer, am Anfang seines Namens erkannt. */
export const selectedHit = (start) => searchDialog().getByRole('option', { name: start, selected: true }).first()
/** Die Lupe in der Titelzeile. */
export const lupe = () => byRole('button', 'Suchen')
/** Die Seitenleiste, am Reiter erkannt: „Dateien“ oder „Work“. */
export const sidebarTab = (name) => byRole('tab', name)

/**
 * Hängt die Hooks des Jobs an den umgebenden `describe` und gibt zurück, womit eine Journey ihre
 * Ausgangslage herstellt. `afterEach` schreibt `agents.json` zurück, löscht, was `make` und `seedChat`
 * anlegten, und stellt die Seitenleiste wieder auf „Dateien“ (der Reiter bleibt je Ordner im Profil).
 */
export function ausgangslage() {
  let agents
  /** Pfade, die `afterEach` löscht: jeweils der oberste Ordner, den es vorher nicht gab. */
  const created = new Set()

  test.beforeAll(async () => {
    agents = await readFile(agentsFile, 'utf8')
  })

  test.afterEach(async () => {
    await writeFile(agentsFile, agents)
    await Promise.all([...created].map((path) => rm(inProject(path), { recursive: true, force: true })))
    created.clear()
    // Eine Journey, die mit offener Suche endet oder abbrach: Die Suche liegt modal über der Seitenleiste.
    if (await exists(searchDialog()).catch(() => false)) {
      await keys(Key.Escape)
      await expect(searchDialog()).not.toBeAttached()
    }
    const files = sidebarTab('Dateien')
    if (await exists(files).catch(() => false)) {
      await files.click()
      await expect(files).toHaveAttribute('aria-selected', 'true')
    }
  })

  /** Merkt sich den obersten Teil von `path`, den es noch nicht gibt; `afterEach` löscht ihn. */
  async function track(path) {
    const parts = path.split('/')
    for (let depth = 1; depth <= parts.length; depth++) {
      const part = parts.slice(0, depth).join('/')
      if (!(await stat(inProject(part)).catch(() => undefined))) {
        created.add(part)
        return
      }
    }
  }

  /** Legt die Datei `path` (relativ zu Nordlicht) mit `content` an. */
  async function make(path, content) {
    await track(path)
    await mkdir(dirname(inProject(path)), { recursive: true })
    await writeFile(inProject(path), content)
  }

  /** Der Chat „Projektübergabe“ liegt in `.minimap/chats/`, dazu die Nachrichten aus `extra` (Name → Inhalt). */
  async function seedChat(extra = {}) {
    await track(chatFolder)
    await mkdir(dirname(inProject(chatFolder)), { recursive: true })
    await cp(chatFixture, inProject(chatFolder), { recursive: true })
    for (const [name, content] of Object.entries(extra)) await writeFile(join(inProject(chatFolder), name), content)
  }

  /** Die Session „Startseite entwerfen“ läuft für diese Journey im Hintergrund; vor `openProject()` aufrufen. */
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

  return { make, track, seedChat, runInBackground, attachStarted }
}
