/**
 * Die Roadmap für Agenten und Minimaps Datenordner (remote-control/570, agenten-zugriff/65): Was hinter einem Verweis
 * darin liegt, fehlt einem Agenten auch in den Zahlen, im Umfang eines Release und als Plandatei. Das Fenster sieht alles.
 * Ob die Roadmap selbst dort liegen darf, fragt die gemeinsame Probe (`entries.platform.test.ts`).
 */
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { roadmapHandlers } from '@src/main/agent-api/roadmap/handlers'
import { roadmapRead } from '@src/shared/agent-api/operations/read-the-roadmap'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import {
  DATA_NAME,
  dataFolderWorld,
  linkTo,
  SECRET_NAME,
  SECRET_TEXT,
  type DataFolderWorld
} from '@tests/files/data-folder-world'
import { codex, owner } from '@tests/support/agent-api-example'

const ticket = (title: string) => `# ${title}\n\n**Type:** task\n\n**Status:** ready-for-agent\n`
const plan = (version: string, ...tickets: string[]) =>
  `---\nschema_version: 1\nversion: "${version}"\nscope:\n${tickets.map((id) => `  - ticket: "${id}"\n`).join('')}---\n`
const undertaking = (title: string, field: string) =>
  `### ${title}\n\n**Warum:** Los.\n\n**Fertig, wenn:** Da.\n\n${field}\n\n`

let world: DataFolderWorld
beforeEach(async () => {
  world = await dataFolderWorld(
    'above',
    {
      [`tickets/02-${SECRET_NAME}.md`]: ticket(SECRET_TEXT),
      [`bereich/issues/01-${SECRET_NAME}.md`]: ticket(SECRET_TEXT),
      'plan.md': plan('0.2.0', 'offen/01')
    },
    {
      beside: {
        'docs/ueberblick/roadmap.md': `## Jetzt\n\n${undertaking('Alles', '**Gehört dazu:** `alle`')}${undertaking('Eins', '**Release:** 0.1.0')}${undertaking('Zwei', '**Release:** 0.2.0')}${undertaking('Verborgen', '**Gehört dazu:** `verborgen`')}`,
        '.scratch/offen/spec.md': '# Offen\n',
        '.scratch/offen/issues/01-a.md': ticket('01: A'),
        '.scratch/releases/plan/0.1.0.md': plan('0.1.0', 'offen/01', 'offen/02', 'verborgen/01')
      }
    }
  )
  const { data, environment } = world
  await linkTo(join(data, 'tickets', `02-${SECRET_NAME}.md`), join(environment, '.scratch/offen/issues/02-b.md'))
  await linkTo(join(data, 'bereich'), join(environment, '.scratch/verborgen'))
  await linkTo(join(data, 'plan.md'), join(environment, '.scratch/releases/plan/0.2.0.md'))
})
afterEach(() => world.dispose())

it('zählt für einen Agenten nichts Verborgenes mit, für das Fenster alles', async () => {
  const { files, environment } = world
  const allowed = () => ({ ok: true as const, level: 'see' as const })
  const gate = createAgentApiGate({
    operations: [roadmapRead],
    handlers: roadmapHandlers({ services: servicesOf(boardServicesOver(boardParts(files))), files }),
    access: { check: allowed, peek: allowed }
  })
  const progressOf = (answer: unknown) =>
    (answer as { value: { sections: { undertakings: object[] }[] } }).value.sections[0]?.undertakings
  // Das Fenster liest zuerst: Was es sah, darf dem Agenten nichts verraten.
  const full = await gate.forWindow.answer({ operation: 'roadmap.read', caller: { ...owner, environment }, input: {} })
  const answer = await gate.answer({ operation: 'roadmap.read', caller: { ...codex, environment }, input: {} })

  expect(progressOf(full)).toMatchObject([
    { progress: { total: 3 } },
    { progress: { basis: 'release', total: 3, missing: 0 } },
    { progress: { basis: 'release', total: 1 } },
    { progress: { total: 1 }, problems: [] }
  ])
  expect(progressOf(answer)).toMatchObject([
    { progress: { total: 1 } },
    // Wie Tickets, die es nicht gibt.
    { progress: { basis: 'release', total: 1, missing: 2 } },
    { progress: { basis: 'release-unavailable', reason: 'missing' } },
    { progress: { total: 0 }, problems: [{ kind: 'area-unknown', value: 'verborgen' }] }
  ])
  expect(JSON.stringify(answer)).not.toMatch(new RegExp(`${SECRET_NAME}|${SECRET_TEXT}|${DATA_NAME}|some-tickets`))
})
