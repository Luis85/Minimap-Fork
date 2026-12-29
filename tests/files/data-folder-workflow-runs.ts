/**
 * Die Zeilen der Workflow-Läufe für die Suite über Minimaps Datenordner (`data-folder-operations.ts`, workflow-board/88).
 * Journal und Aktivierungen liegen im Profil, nennen aber Fassungen und Tickets; Wirkungsplan und Belegbasis lesen die
 * Bibliothek.
 */
import { expect } from 'vitest'
import type { ServiceViewer } from '../../src/main/ports/environment-services'
import { createRunFeeds } from '../../src/main/workflow/runs/feeds'
import { olderSeen } from '@src/main/workflow/runs/older'
import { librarySeenBy, viewsSeenBy } from '../../src/main/workflow/runs/library-seen'
import { WORKFLOW_FOLDER } from '../../src/shared/contract/workflows'
import type { AgentApiHandlerParts } from '../../src/main/agent-api'
import type { Disposable } from '../../src/main/ports/disposable'
import type { SharedService } from '../../src/main/ports/environment-services'
import type { WorkflowRuns } from '../../src/main/ports/workflow-runs'
import type { AbsolutePath } from '../../src/shared/brands'
import { boardParts, servicesOf } from '../fakes/agent-board'
import { workflowStores } from '../fakes/workflow-profile'
import { finishedRun } from '../support/finished-run'
import { runServiceOver } from '../support/run-services'
import { workflowProject } from '../support/workflow-project'
import type { OperationRow } from './data-folder-operations'
import { SECRET_NAME, type DataFolderWorld } from './data-folder-world'

const GATE_CALLERS = ['minimap-agent', 'external'] as const
/** Der Bibliothek genügt schon ein Verweis zum Ablehnen; dort belegt die Lage nichts über den Datenordner. */
const NO_LINKS = ['inside'] as const
const head = 'a'.repeat(40)
const TICKET = `.scratch/bereich/issues/01-${SECRET_NAME}.md`
const VERSION = `${SECRET_NAME}.bpmn`

type GateOver = (
  world: DataFolderWorld,
  more?: Partial<AgentApiHandlerParts>
) => {
  answer(operation: string, input: unknown, kind: (typeof GATE_CALLERS)[number]): Promise<{ answer: object }>
}

/** Ein Lauf, der eine Fassung des Projekts prüfte: Seine Belegbasis hinge ohne die Regel nur am Monitor. */
const measured = (id: string) => {
  const review = { path: '.scratch/a/issues/01-a.md', hash: 'h', index: 0, head, id, version: '1' }
  const measurement = {
    ...{ commit: head, complete: true, requirement: 'b'.repeat(64), environment: 'c'.repeat(64) },
    ...{ required: ['definition'], inputs: [{ id: 'definition', hash: 'd'.repeat(64) }] }
  }
  return {
    list: () => ({ items: [{ run: { runId: 'lauf', review }, usage: [] }] }) as never,
    basis: async () => ({ original: measurement, current: measurement }),
    preview: async () => ({ reason: 'changed' as const }),
    repeat: async () => ({ runId: 'lauf' })
  }
}

/** Der echte Dienst über den Dateien der Welt; `stop` beendet seinen Takt. */
function startingOver(world: DataFolderWorld, stores = workflowStores()) {
  const running: Partial<Disposable>[] = []
  const { create } = runServiceOver(world.files, () => [world.environment], stores).workflowRuns as {
    create(environment: AbsolutePath): SharedService<WorkflowRuns>
  }
  const services = servicesOf({
    workflowRuns: {
      create(environment) {
        const shared = create(environment)
        running.push(shared)
        return shared
      }
    }
  })
  return { services, stop: () => running.forEach((one) => one.dispose?.()) }
}

/** Eine Fassung im Datenordner: Wer sie nicht sieht, erfährt `changed`, sonst fehlt nur noch die Erteilung. */
const starts = (gateOver: GateOver, operation: string, step: object = {}): OperationRow => ({
  files: 'rule',
  async probe() {
    const { id, published: file, files } = await workflowProject(SECRET_NAME)
    return {
      ...{ stored: files, callers: GATE_CALLERS, situations: NO_LINKS },
      async call(world, caller) {
        const input = { id, version: '1', file, ...step }
        const { services, stop } = startingOver(world)
        const kind = caller as (typeof GATE_CALLERS)[number]
        const { answer } = await gateOver(world, { services }).answer(operation, input, kind).finally(stop)
        return 'reason' in answer && answer.reason === 'denied' ? [answer, SECRET_NAME] : answer
      }
    }
  }
})

/** Ein Auslöser, der auf eine Entscheidung wartet: Sieht der Dienst seine Fassung nicht, weiß er nichts über sie. */
const catchingUp = (gateOver: GateOver): OperationRow => ({
  files: 'rule',
  async probe() {
    const { id, published: file, files } = await workflowProject(SECRET_NAME)
    return {
      ...{ stored: files, callers: GATE_CALLERS, situations: NO_LINKS },
      async call(world, caller) {
        const stores = workflowStores()
        const { environment } = world
        const actor = 'human:' + crypto.randomUUID()
        const trigger = { kind: 'schedule', minutes: 60, missed: 'ask', limit: 1 } as const
        const waiting = { status: 'waiting', stamp: '', next: 1, missed: 1, nonce: 'n', unattended: true } as const
        const entry = { id, version: '1', file, actor, environment, trigger, completed: [], keys: ['k'], ...waiting }
        expect(stores.workflows.triggers.change(() => ({ actor, entries: [entry] }))).toBe('saved')
        const { services, stop } = startingOver(world, stores)
        const input = { file, next: 1, decision: 'latest' }
        const kind = caller as (typeof GATE_CALLERS)[number]
        const { answer } = await gateOver(world, { services }).answer('workflows.catch-up', input, kind).finally(stop)
        const read = stores.workflows.triggers.read()
        const left = 'value' in read ? read.value?.entries[0]?.reason : undefined
        // Dass ihr Rechte fehlen und der Auslöser aussetzt, weiß nur, wer die Fassung las.
        return left === 'rights' ? [answer, SECRET_NAME] : answer
      }
    }
  }
})

/** Das Ticket, dessen Prüfung jemand wiederholt, liegt im Datenordner. */
const repeating = (gateOver: GateOver): OperationRow => ({
  files: 'rule',
  probe: () => ({
    stored: { [TICKET]: SECRET_NAME },
    callers: GATE_CALLERS,
    async call(world, caller) {
      const { board } = boardParts(world.files)
      const seen = { files: world.files, board }
      const services = servicesOf({
        workflowRuns: {
          create: (environment) => ({
            for: (viewer) =>
              ({ isOpen: () => true, ...librarySeenBy(seen, viewer, environment, measured('review')) }) as never
          })
        }
      })
      const { answer } = await gateOver(world, { services }).answer(
        'workflows.repeat',
        { path: world.entry(TICKET), hash: 'h', index: 0, head, id: 'review', version: '1' },
        caller as (typeof GATE_CALLERS)[number]
      )
      return 'value' in answer ? [answer, SECRET_NAME] : answer
    }
  })
})

/** Steuern liest und schreibt nur das Laufjournal im Profil; diesen Lauf gibt es dort nicht. */
const steered = () => {
  const lauf = { runId: 'lauf', sequence: 1 }
  const none = (more: object = {}) => ({ files: 'none' as const, input: { ...lauf, ...more } })
  return {
    ...{ 'workflows.pause': none(), 'workflows.resume': none(), 'workflows.stop': none() },
    ...{ 'workflows.cancel': none(), 'workflows.restart': none(), 'workflows.fork': none() },
    'workflows.compensate': none({ targetId: 'zurueck' }),
    'workflows.answer': none({ invocationId: 1, questionId: 'frage', answer: 'accept' }),
    'workflows.retry': none({ invocationId: 1 }),
    'workflows.reconcile': none({ invocationId: 1, outcome: 'completed' }),
    'workflows.intercept': none({ skip: 'wache' })
  }
}

/** Ein Strom oder eine Antwort über einen Lauf, einen Prüflauf und einen Auslöser, deren Dateien im Datenordner liegen. */
const followed = (gateOver: GateOver, operation: string, input: object = {}): OperationRow => ({
  files: 'rule',
  probe: () => ({
    stored: { [TICKET]: '# 01: A\n', [`${WORKFLOW_FOLDER}/${VERSION}`]: '<a/>' },
    ...{ callers: GATE_CALLERS, situations: NO_LINKS },
    async call(world, caller) {
      const quiet = { dispose: () => {} }
      // Ein Strom prüft das ganze Journal; ihm genügt der Prüflauf im Hintergrund.
      const listed = operation.includes('.watch-') ? [] : [finishedRun('lauf', SECRET_NAME, VERSION)]
      const archived = {
        older: () => [[finishedRun('abgelegt', SECRET_NAME, VERSION).run]],
        one: () => undefined
      }
      const entry = { id: 'a', version: '1', file: VERSION, status: 'active' as const }
      const create = (environment: AbsolutePath) => {
        const feeds = createRunFeeds({
          environment,
          registry: { environmentPages: () => [] },
          list: async () => ({
            items: listed,
            background: [{ path: TICKET, hash: 'h', index: 0, state: 'pending' }]
          }),
          triggers: async () => ({ actor: 'a', entries: [{ ...entry, parallel: 1, queued: 0, next: 0, missed: 0 }] }),
          watch: () => quiet,
          overview: () => ({ lane: undefined, works: [], haltedTickets: [] }),
          onTick: () => quiet,
          archived: archived.one,
          log: { error: () => {} }
        })
        return {
          for: (viewer: ServiceViewer) => {
            const seen = viewsSeenBy(world.files, viewer, environment)
            return {
              followRuns: () => feeds.runs(seen),
              followTriggers: () => feeds.triggers(seen),
              readRuns: () => feeds.readRuns(seen),
              // Auch ein abgelegter Lauf nennt die Datei (checks/07).
              readOlder: olderSeen({ ready: undefined, archived }, seen),
              readTriggers: () => feeds.readTriggers(seen)
            } as never
          },
          dispose: feeds.dispose
        }
      }
      const services = servicesOf({ workflowRuns: { create } })
      const kind = caller as (typeof GATE_CALLERS)[number]
      return (await gateOver(world, { services }).answer(operation, input, kind)).answer
    }
  })
})

export const workflowRunRows = (gateOver: GateOver) =>
  ({
    'workflows.watch-runs': followed(gateOver, 'workflows.watch-runs'),
    'workflows.watch-triggers': followed(gateOver, 'workflows.watch-triggers'),
    'workflows.list-runs': followed(gateOver, 'workflows.list-runs'),
    'workflows.show-run': followed(gateOver, 'workflows.show-run', { run: 'lauf' }),
    'workflows.list-triggers': followed(gateOver, 'workflows.list-triggers'),
    'workflows.watch-stack': { files: 'none', input: {} },
    'workflows.startable-agents': { files: 'none', input: {} },
    'workflows.effect-plan': {
      files: 'rule',
      async probe() {
        const { id, published, files } = await workflowProject(SECRET_NAME)
        return {
          ...{ stored: files, callers: GATE_CALLERS, situations: NO_LINKS },
          async call(world, caller) {
            const input = { id, version: '1', file: published }
            return gateOver(world).answer('workflows.effect-plan', input, caller as (typeof GATE_CALLERS)[number])
          }
        }
      }
    },
    'workflows.grant': { files: 'human' },
    'workflows.revoke': { files: 'none', input: { file: 'Review.bpmn' } },
    'workflows.save-secret': { files: 'none', input: { name: 'registry', value: 'geheim' } },
    'workflows.activate': { files: 'human' },
    // Den Inhalt der Dateien sieht nur der Mensch; ein Agent erfährt, was aus seiner Bitte wurde.
    'workflows.request-grant': {
      files: 'rule',
      async probe() {
        const { id, published, files } = await workflowProject(SECRET_NAME)
        return {
          ...{ stored: files, callers: GATE_CALLERS, situations: NO_LINKS },
          async call(world, caller) {
            const input = { id, version: '1', file: published, reason: 'Prüfen' }
            const kind = caller as (typeof GATE_CALLERS)[number]
            const { answer } = await gateOver(world).answer('workflows.request-grant', input, kind)
            // `granted` heißt: Er fand die Fassung, und sie braucht keine Freigabe.
            const found = 'value' in answer || ('reason' in answer && answer.reason === 'granted')
            return found ? [answer, SECRET_NAME] : answer
          }
        }
      }
    },
    'workflows.list-grant-requests': { files: 'none', input: {} },
    'workflows.withdraw-grant-request': { files: 'none', input: { request: 'bitte' } },
    'workflows.pending-grant-requests': { files: 'human' },
    'workflows.decide-grant-request': { files: 'human' },
    'workflows.start': starts(gateOver, 'workflows.start'),
    'workflows.repeat': repeating(gateOver),
    'workflows.test-service': starts(gateOver, 'workflows.test-service', {
      ...{ nodeId: 'step', runId: 'probe', confirmed: true }
    }),
    'workflows.catch-up': catchingUp(gateOver),
    'workflows.deactivate': { files: 'none', input: { file: 'Review.bpmn' } },
    ...steered(),
    'workflows.run-basis': {
      files: 'rule',
      async probe() {
        const { id, files } = await workflowProject(SECRET_NAME)
        return {
          ...{ stored: files, callers: GATE_CALLERS, situations: NO_LINKS },
          async call(world, caller) {
            const services = servicesOf({
              workflowRuns: {
                create: (environment) => ({
                  for: (viewer) => librarySeenBy(world, viewer, environment, measured(id)) as never
                })
              }
            })
            const { answer } = await gateOver(world, { services }).answer(
              'workflows.run-basis',
              { runId: 'lauf', head },
              caller as (typeof GATE_CALLERS)[number]
            )
            const { basis } = (answer as { value: { basis: object | null } }).value
            // Die Belegbasis nennt nur Hashes; dass es eine gibt, sagt schon, dass er die Fassung las.
            return basis ? [answer, SECRET_NAME] : answer
          }
        }
      }
    }
  }) satisfies Readonly<Record<string, OperationRow>>
