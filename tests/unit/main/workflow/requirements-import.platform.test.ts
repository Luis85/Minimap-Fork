/**
 * Der Import neben dem Board an Verweisen (workflow-board/67, M2-8): Beide vergeben die Nummern in demselben Ordner.
 * Eigene Datei, weil Verweise unter Windows Rechte brauchen; alles andere steht in `requirements-import.test.ts`.
 */
import { mkdir, readdir, symlink } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { numbersKey } from '@src/main/workflow/board'
import { writeImport } from '@src/main/workflow/requirements-import'
import { createTicket } from '@src/main/workflow/write-ticket'
import { entryPath } from '@src/shared/brands'
import { messagesFor } from '@src/shared/i18n'
import type { ImportPlan, PlannedTicket } from '@src/shared/workflow/import/plan-model'
import { importOutcomes } from '@src/shared/workflow/import/preview-model'
import { fileHeadings } from '@src/shared/workflow/prompt'
import { environment, useWorkflowEnvironment, write } from './workflow.testutil'

useWorkflowEnvironment()

const labels = { criteria: fileHeadings.de.criteria, ...messagesFor('de').workflow.requirementsImport.file }

const planned = (at: number): PlannedTicket => ({
  number: String(at + 1).padStart(2, '0'),
  title: `Import ${at}`,
  description: '',
  ticketType: 'task',
  status: 'needs-triage',
  sourcePath: `quelle/${at}.md`,
  body: '',
  origin: []
})

it.skipIf(process.platform === 'win32').each([
  ['der Basisordner', '.scratch', 'docs/tickets', 'docs/tickets/eins/issues'],
  ['das Feature', '.scratch/eins', '../docs/eins', 'docs/eins/issues'],
  ['nur sein issues/', '.scratch/eins/issues', '../../docs/issues', 'docs/issues']
])('%s ist ein Verweis: Import und neue Tickets teilen sich die Nummern (M2-8)', async (_, link, to, issues) => {
  await mkdir(join(environment, issues), { recursive: true })
  await mkdir(join(environment, link, '..'), { recursive: true })
  await symlink(to, join(environment, link))
  const tickets = Array.from({ length: 10 }, (_one, at) => planned(at))
  const feature = { folder: 'eins', title: 'Eins', description: '', sunset: false, existing: true as const, tickets }
  const counts = Object.fromEntries(importOutcomes.map((outcome) => [outcome, 0])) as ImportPlan['counts']
  const plan: ImportPlan = {
    ...{ epics: [], overflowEpics: [], features: [feature], counts, outcomes: [] },
    links: new Map()
  }
  const hooks = { saveEpics: async () => ({ added: [], full: [] }), progress: vi.fn() }

  const [imported, ...made] = await Promise.all([
    writeImport(write(), plan, labels, hooks),
    ...tickets.map((_one, at) =>
      createTicket(write(), { feature: 'eins', title: `Neu ${at}`, type: 'task', description: '' })
    )
  ])

  expect(imported.failed).toEqual([])
  expect(made.map(({ kind }) => kind)).toEqual(tickets.map(() => 'created'))
  const numbers = (await readdir(join(environment, issues))).map((name) => Number(name.slice(0, 2)))
  expect(numbers.toSorted((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_one, at) => at + 1))
})

// Ein Bug aus einer Prüfung entsteht im Worktree, fragt aber nach dem Hauptordner: Dort fehlt `issues/` dann vielleicht noch.
it.skipIf(process.platform === 'win32').each([
  ['das Feature', '.scratch/eins', '../docs/eins', 'docs/eins'],
  ['der Basisordner, das Feature fehlt', '.scratch', 'docs/tickets', 'docs/tickets']
])(
  '%s ist ein Verweis: Die Warteschlange bleibt dieselbe, wenn issues/ erst entsteht (BOARD67-11)',
  async (...link) => {
    const [, at, to, target] = link
    await mkdir(join(environment, target), { recursive: true })
    await mkdir(join(environment, at, '..'), { recursive: true })
    await symlink(to, join(environment, at))
    const issues = entryPath('.scratch', 'eins', 'issues')
    const before = await numbersKey(write(), issues)
    await mkdir(join(environment, issues), { recursive: true })
    expect(before).toBe(await numbersKey(write(), issues))
  }
)
