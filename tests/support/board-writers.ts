/**
 * Wer Tickets schreibt, über demselben Board im Speicher (workflow-board/72): die Route des Fensters, die CLI, ein Aufruf
 * am Tor je Art von Aufrufer und der Import. Für die Tests, die Fenster und CLI vergleichen oder zugleich schreiben lassen.
 */
import type * as v from 'valibot'
import { boardParts, boardServicesOver, servicesOf, type ServicesOfTest } from '../fakes/agent-board'
import { fakePage } from '../fakes/connection'
import { memoryImportPlanner } from '../fakes/import-planner'
import { memoryMarkdownSource } from '../fakes/markdown-source'
import { memoryFiles } from '../fakes/memory-files'
import type { takeBackClock } from '../fakes/quick-acceptance'
import { sha256OfBytes } from '@src/main/adapters/node-hash'
import { routeWorkflow, type WorkflowParts } from '@src/main/ipc/routes/workflow'
import type { WindowConnection } from '@src/main/ports/connection'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { createRequirementsImports, type ReviewSources } from '@src/main/workflow'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { workflow } from '@src/shared/contract/workflow'
import type { BoardTicketChange } from '@src/shared/workflow/model'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { owner, U } from './agent-api-example'
import { boardFaces } from './board-faces'
import { routeHarness } from './route-harness'
import { windowOperations } from './window-operations'

type NewTicket = v.InferInput<typeof workflow.createTicket.input>

interface WriterOptions {
  /** Die Stufe der CLI; ohne Angabe „Steuern“, `null`: keine. */
  level?: GrantLevel | null
  /** Der Datei-Port, wenn der Test ihn stört. */
  wrap?: (files: EnvironmentFiles) => EnvironmentFiles
  worktrees?: readonly ViewWithChanges[]
  /** Was der Import liest. */
  source?: Record<string, string>
  /** Die Uhr der Rücknahmen einer schnellen Abnahme (workflow-board/82). */
  clock?: ReturnType<typeof takeBackClock>
  /** Woraus die Prüfung liest, etwa die Änderungen im Worktree eines Tickets. */
  review?: ReviewSources
}

export async function boardWriters(
  content: Record<string, string | Uint8Array>,
  { level = 'control', wrap = (files) => files, worktrees, source = {}, clock, review }: WriterOptions = {}
) {
  const memory = memoryFiles(content)
  const page = fakePage(1) as WindowConnection
  const parts = boardParts(wrap(memory), [{ page, environment: { path: U, name: 'U' } }], worktrees)
  const given: ServicesOfTest = {
    ...boardServicesOver({ ...parts, ...(clock && { clock }), ...(review && { review }) }),
    requirementsImport: {
      create: createRequirementsImports({
        ...parts,
        ...{ markdownSource: memoryMarkdownSource(source), importPlanner: memoryImportPlanner() }
      } as never)
    }
  }
  const services = servicesOf(given, () => [U])
  const faces = await boardFaces(services, level ?? undefined)
  const operations = windowOperations(services, parts.registry as never)
  const route = routeHarness<WindowConnection>((router) =>
    routeWorkflow(router, { ...parts, operations } as unknown as WorkflowParts)
  )
  return {
    ...faces,
    parts,
    services,
    environment: U,
    /** Der Inhalt einer Datei als Text, `undefined`, wenn es sie nicht gibt. */
    text: (path: string) => {
      const data = memory.contents().get(path)
      return data && new TextDecoder().decode(data)
    },
    /** Jede Datei mit ihrem Inhalt, zum Vergleichen zweier Welten. */
    contents: () =>
      Object.fromEntries(
        [...memory.contents()].map(([path, data]) => [path, Buffer.from(data).toString('base64')] as const).toSorted()
      ),
    revision: (path: string) => sha256OfBytes(memory.contents().get(path)!),
    /** Wie die Oberfläche ein Ticket ändert. */
    update: (path: string, hash: string, change: BoardTicketChange) =>
      route.call(workflow.update, { path: path as never, hash, change }, page),
    create: (input: NewTicket) => route.call(workflow.createTicket, input, page),
    /** Eine andere Anfrage des Fensters, etwa an Features (workflow-board/80). */
    ask: <E extends Parameters<typeof route.call>[0]>(entry: E, input: v.InferInput<E['input']>) =>
      route.call(entry, input, page),
    /** Importiert `source` mit der vorgeschlagenen Zuordnung. */
    async import() {
      const ref = { holder: 'fenster', source: '/quelle' }
      const target = { caller: owner, environment: U }
      return services.use('requirementsImport', target, async (imports) => {
        const opened = await imports.open(ref)
        return 'reason' in opened ? opened : imports.run(ref, opened.mapping)
      })
    }
  }
}
