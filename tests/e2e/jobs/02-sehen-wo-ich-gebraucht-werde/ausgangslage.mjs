// Ausgangslage für Job 02 „Sehen, wo ich gebraucht werde“ (job.md): Nordlicht und dazu, je Journey,
// Sessions im Hintergrund, Subagents, Tickets und Zeilen in Transkripten. `afterEach` stellt alles zurück.
import { mkdir, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { byRole, e2eRoot, exists, expect, test } from '../../support/harness.mjs'
import { project } from '../../support/shared.mjs'

export const agentsFile = join(e2eRoot, 'agents.json')
export const transcripts = join(e2eRoot, 'claude', 'projects', project.replace(/[^a-zA-Z0-9]/g, '-'))
export const sessionId = (number) => `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`
export const transcriptOf = (id) => join(transcripts, `${id}.jsonl`)
/** Die gestartete Session; ihre kurze ID im Transkript muss sie eindeutig nennen. */
export const childId = 'abcd1234-0000-4000-8000-000000000016'
/** Das Feature „Baum“ mit Ticket 01 (Use Case 3). */
const scratch = join(project, '.scratch', 'baum')
/** Die Subagents der beendeten Session (Use Case 2). */
export const subagentsOf = (id) => join(transcripts, id, 'subagents')

/** Die Sessions, deren Transkript eine Journey ändert: wartend (1) und beendet (3). */
const touched = [sessionId(1), sessionId(3)]

/** Ein Eintrag in `agents.json`: Die Session läuft im Hintergrund und lässt sich im Vollbild öffnen. */
export const background = (id, attachId, status = 'idle') => ({
  sessionId: id,
  id: attachId,
  kind: 'background',
  status,
  cwd: project,
  startedAt: Date.now()
})

/** Eine Zeile im Transkript einer Session. */
export const line = (id, entry) => `${JSON.stringify({ sessionId: id, cwd: project, ...entry })}\n`

/**
 * Hängt die Hooks des Jobs an den umgebenden `describe`: liest `agents.json` und die Transkripte, die
 * Journeys ändern, und schreibt sie nach jeder Journey zurück, samt Zeitstempel; löscht Subagents,
 * Ticket und gestartete Session. Die Seitenleiste steht danach wieder auf „Dateien“ (der Reiter
 * bleibt je Ordner im Profil, die Fälle danach erwarten den Explorer).
 */
export function ausgangslage() {
  let agents
  const saved = new Map()
  test.beforeAll(async () => {
    agents = await readFile(agentsFile, 'utf8')
    for (const id of touched) {
      const file = transcriptOf(id)
      const { atime, mtime } = await stat(file)
      saved.set(file, { text: await readFile(file, 'utf8'), atime, mtime })
    }
  })
  test.afterEach(async () => {
    await writeFile(agentsFile, agents)
    for (const [file, { text, atime, mtime }] of saved) {
      await writeFile(file, text)
      await utimes(file, atime, mtime)
    }
    await rm(scratch, { recursive: true, force: true })
    await rm(transcriptOf(childId), { force: true })
    for (const id of touched) await rm(join(transcripts, id), { recursive: true, force: true })
    const files = byRole('tab', 'Dateien')
    if (await exists(files).catch(() => false)) {
      await files.click()
      await expect(files).toHaveAttribute('aria-selected', 'true')
    }
  })

  /** Diese Sessions laufen zusätzlich, wie `claude agents` sie meldet; vor `openProject()` oder mitten in der Journey. */
  const run = (...extra) => writeFile(agentsFile, JSON.stringify([...JSON.parse(agents), ...extra]))
  /** Wie `run`, nur ohne die Session `id` der Vorlage. */
  const runInstead = (id, ...extra) =>
    writeFile(agentsFile, JSON.stringify([...JSON.parse(agents).filter((agent) => agent.sessionId !== id), ...extra]))

  return { run, runInstead }
}

/** Ein Feature „Baum“ mit Ticket 01, an dem die Session `linked` hängt. */
export async function seedTicket(linked) {
  await mkdir(join(scratch, 'issues'), { recursive: true })
  await writeFile(join(scratch, 'spec.md'), '---\ndescription: "Test des Session-Baums."\n---\n# Baum\n')
  await writeFile(
    join(scratch, 'issues', '01-ansicht.md'),
    `---
sessions: ["${linked}"]
---
# 01: Ansicht prüfen

**What to build:** Die Ansicht.

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] a
`
  )
}

/** Nimmt das Feature „Baum“ wieder weg. */
export const removeTicket = () => rm(scratch, { recursive: true, force: true })
