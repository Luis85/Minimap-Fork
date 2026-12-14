// Ausgangslage für Job 12 „Nichts verlieren“ (job.md): Nordlicht und dazu je Journey Dateien mit
// ungespeicherten Änderungen, eine zweite Umgebung oder Sessions im Hintergrund. `afterEach` stellt
// `agents.json` wieder her und löscht, was die Journey angelegt hat, auch nach einem Abbruch.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, e2eRoot, inPage, keys, test, waitUntil } from '../../support/harness.mjs'
import { project } from '../../support/shared.mjs'

const agentsFile = join(e2eRoot, 'agents.json')
const transcriptFolder = join(e2eRoot, 'claude', 'projects', project.replace(/[^a-zA-Z0-9]/g, '-'))

export const fileRow = (name) => byRole('treeitem', name)
export const editor = () => byRole('textbox', 'Text der Datei')
export const unsavedMark = () => byRole('img', 'Ungespeicherte Änderungen')
/** Die Rückfrage zu ungespeicherten Änderungen im Fenster. */
export const unsavedQuestion = (name) => byRole('dialog', `„${name}“ hat ungespeicherte Änderungen.`)
/** Die Seitenleiste zeigt, was zuletzt gewählt war; der Explorer steht unter „Dateien“. */
export const showFiles = () => byRole('tab', 'Dateien').click()
export const inProject = (name) => join(project, name)
export const read = (name) => readFile(inProject(name), 'utf8')
/** Was in der PTY einer Session ankam, wie es das nachgebaute `claude attach` las. */
export const received = (attachId) => readFile(join(e2eRoot, `eingabe-${attachId}`), 'utf8')
export const attachRunning = (attachId) =>
  received(attachId).then(
    () => true,
    () => false
  )

/** Setzt die Schreibmarke ans Ende des Textes und tippt. */
export async function typeAtEnd(text) {
  await editor().evaluate((field) => {
    field.focus()
    field.setSelectionRange(field.value.length, field.value.length)
  })
  await keys(text)
}

/**
 * Hängt die Hooks des Jobs an den umgebenden `describe` und gibt zurück, womit eine Journey ihre
 * Ausgangslage anlegt. Alles davon räumt `afterEach` auf.
 */
export function ausgangslage() {
  let agents
  /** Pfade, die `afterEach` löscht (Dateien, Ordner, Transkripte, Mitschriften). */
  const created = new Set()

  test.beforeAll(async () => {
    agents = await readFile(agentsFile, 'utf8')
  })
  test.afterEach(async () => {
    await writeFile(agentsFile, agents)
    await Promise.all([...created].map((path) => rm(path, { recursive: true, force: true })))
    created.clear()
  })

  /** Legt `name` mit `content` in der Umgebung an. */
  async function make(name, content) {
    created.add(inProject(name))
    await writeFile(inProject(name), content)
  }

  /** Legt einen leeren Ordner neben Nordlicht an, als zweite Umgebung. */
  async function makeFolder(name) {
    const folder = join(e2eRoot, name)
    created.add(folder)
    await mkdir(folder, { recursive: true })
    return folder
  }

  /**
   * Sessions laufen im Hintergrund (`agents.json`); vor `openProject()` aufrufen. Mit `title`
   * bekommt die Session ein Transkript mit diesem Namen, wie Claude Code es schreibt.
   */
  async function runInBackground(...running) {
    const entries = []
    for (const { sessionId, attachId, status = 'idle', title } of running) {
      created.add(join(e2eRoot, `eingabe-${attachId}`))
      entries.push({ sessionId, id: attachId, kind: 'background', status, cwd: project, startedAt: Date.now() })
      if (title) await writeTranscript(sessionId, title)
    }
    // Eine Session der Vorlage mit derselben ID läuft für diese Journey anders: Ihr Eintrag weicht.
    const ids = new Set(entries.map(({ sessionId }) => sessionId))
    const seeded = JSON.parse(agents).filter(({ sessionId }) => !ids.has(sessionId))
    await writeFile(agentsFile, JSON.stringify([...seeded, ...entries]))
  }

  async function writeTranscript(sessionId, title) {
    const transcript = join(transcriptFolder, `${sessionId}.jsonl`)
    created.add(transcript)
    const origin = { sessionId, cwd: project, timestamp: new Date().toISOString() }
    const lines = [
      { ...origin, type: 'user', message: { role: 'user', content: 'Probe' } },
      {
        ...origin,
        type: 'assistant',
        message: { role: 'assistant', model: 'claude-sonnet-5-5', content: [{ type: 'text', text: 'Erledigt.' }] }
      },
      { type: 'custom-title', sessionId, customTitle: title }
    ]
    await writeFile(transcript, lines.map((line) => JSON.stringify(line)).join('\n') + '\n')
  }

  /** Eine Mitschrift, die erst eine spätere Session anlegt (etwa nach „Fortsetzen“), räumt `afterEach` mit auf. */
  const forget = (attachId) => created.add(join(e2eRoot, `eingabe-${attachId}`))

  return { make, makeFolder, runInBackground, forget }
}

/** Sobald es die Mitschrift gibt, läuft das nachgebaute `attach` der Session. */
export const attachStarted = (attachId) =>
  waitUntil(() => attachRunning(attachId), { timeoutMsg: `Das nachgebaute attach für ${attachId} startete nicht.` })

/**
 * Der Hauptprozess liest `agents.json` nur alle 2 s; erst wenn er die Session laufen sieht, fragt
 * „Minimap beenden“ nach ihr. Hängt sich das Fenster selbst an, heißt ihr Ort `app`
 * (stores/terminals.ts, syncWithSessions); für die Rückfrage zählt beides (shared/session.ts).
 */
export const mainSeesRunning = (sessionId) =>
  waitUntil(
    () =>
      inPage(
        async (id) =>
          (await window.minimap.sessions.list()).sessions.some(
            (session) =>
              session.id === id &&
              session.status === 'running' &&
              (session.location === 'background' || session.location === 'app')
          ),
        sessionId
      ),
    { timeoutMsg: 'Der Hauptprozess sieht die Session nicht im Hintergrund laufen.' }
  )
