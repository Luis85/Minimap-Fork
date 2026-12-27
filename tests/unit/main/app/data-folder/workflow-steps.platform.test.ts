/**
 * Was ein Workflow aus seiner BPMN-Datei schreibt und liest (agenten-zugriff/65, M2-70): Ziel und Arbeitsordner eines
 * Dienstschritts und der Pfad eines Warteknotens stehen in einer Datei, die ein Agent schreiben kann. Gerufen wird der
 * Zusammenbau der App (`withWorkflowActors`), damit ein Ausführer an der Regel vorbei auffällt.
 */
import { describe, expect, it } from 'vitest'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { withWorkflowActors } from '@src/main/app/workflow-actors'
import { noteLimit } from '@src/main/autopilot'
import type { RouteDependencies } from '@src/main/ipc/routes/all'
import { projectEvents, type WorkflowExecution } from '@src/main/workflows'
import { startWorkflow } from '@src/shared/workflows/engine'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { fakeAppData } from '@tests/fakes/app-data'
import { fakeSetupShell } from '@tests/fakes/setup-shell'
import { probe, type ProbeEntry } from '@tests/files/data-folder-probe'
import { SECRET_NAME, SECRET_TEXT, type DataFolderWorld, type Situation } from '@tests/files/data-folder-world'

const LIMIT = { timeout: 60_000 }
const TICKET = '.scratch/bereich/issues/01-karte.md'
const TICKET_TEXT = `# 01: Karte\n\n${SECRET_TEXT}\n\n**Status:** ready-for-agent\n\n## Comments\n`
const shape = { x: 0, y: 0, width: 40, height: 30 }

/** Der Auftrag eines Dienstschritts mit `action`, wie ihn die Laufsteuerung gibt. */
function execution(world: DataFolderWorld, action: Record<string, unknown>): WorkflowExecution {
  const settings = { action, completion: 'result', rights: 'full' }
  const node: WorkflowNode = { ...shape, id: 'schritt', kind: 'service', settings }
  const definition: WorkflowDefinition = {
    ...{ id: 'probe', name: 'Probe', version: '1', lanes: [] },
    nodes: [{ ...shape, id: 's', kind: 'start' }, node, { ...shape, id: 'e', kind: 'end' }],
    flows: [
      { id: 'eins', sourceId: 's', targetId: 'schritt' },
      { id: 'zwei', sourceId: 'schritt', targetId: 'e' }
    ]
  }
  const start = startWorkflow(definition, 'run')
  if ('reason' in start || !start.commands[0]) throw new Error('Auftrag fehlt')
  const [command] = start.commands
  const checkpoint = { sequence: 1, at: 1, kind: 'start' as const, state: start.state, issued: [command.invocationId] }
  return {
    environment: world.environment,
    ...{ node, command, secrets: new Map<string, string>() },
    run: { runId: 'run', definition, checkpoints: [checkpoint] }
  }
}

/** Führt den Schritt mit den Ausführern der App aus; dazu, in welchen Ordnern der Umgebung ein Befehl begann. */
async function step(world: DataFolderWorld, action: Record<string, unknown>) {
  const shell = fakeSetupShell()
  const parts = {
    files: world.files,
    nativeSessions: { claimWriter: async () => ({ value: { dispose: () => {} } }) },
    registry: { environmentPages: () => [], environmentOf: () => undefined },
    opener: { openEnvironments: () => [] },
    ...{ sessions: {}, policy: { allows: () => true }, system: { dialog: {} }, scopes: {}, worktrees: {} },
    providers: { targets: () => [], resolve: () => undefined },
    preferences: { get: () => ({ reason: 'storage' }) },
    platform: { id: process.platform },
    workflows: jsonWorkflows(fakeAppData()),
    claudeReady: {}
  } as unknown as RouteDependencies
  const { workflowActors } = withWorkflowActors(parts, shell, { realPath: async (path) => path })
  const input = execution(world, action)
  const actor = workflowActors?.executors.find((one) => one.available(input.node))
  if (!actor) throw new Error('Dienst fehlt')
  const { value } = await actor.execute(input)
  return [value, shell.calls.map(({ options }) => String(options.cwd).slice(world.environment.length))]
}

const service = (
  stored: Readonly<Record<string, string>>,
  action: (world: DataFolderWorld) => Record<string, unknown>,
  situations: readonly Situation[] = ['above', 'inside']
): ProbeEntry => ({ stored, situations, callers: ['recipient'], call: (world) => step(world, action(world)) })

const STEPS: Readonly<Record<string, ProbeEntry>> = {
  'eine neue Datei': service({ [`ablage/${SECRET_NAME}.md`]: SECRET_TEXT }, ({ entry }) => ({
    ...{ kind: 'file', target: entry('ablage/neu.md'), text: 'neu' }
  })),
  'ein Kommentar im Ticket': service(
    { [TICKET]: TICKET_TEXT },
    () => ({ kind: 'ticket', target: TICKET, text: 'fertig' }),
    ['inside']
  ),
  'ein Skript': service({ [`${SECRET_NAME}/lauf.js`]: SECRET_TEXT }, ({ entry }) => ({
    ...{ kind: 'script', target: 'lauf.js', cwd: entry(SECRET_NAME) }
  })),
  'der Ordner eines Befehls': service({ [`${SECRET_NAME}/a.md`]: SECRET_TEXT }, ({ entry }) => ({
    ...{ kind: 'command', target: 'npm test', cwd: entry(SECRET_NAME) }
  }))
}

describe('Dienstschritt eines Workflows', () => {
  it.each(Object.entries(STEPS))('%s bleibt aus dem Datenordner heraus', LIMIT, async (_name, entry) => {
    expect(await probe(entry)).toEqual([])
  })
})

describe('Warteknoten eines Workflows', () => {
  it('sagt über eine Datei im Datenordner nicht, ob es sie gibt', LIMIT, async () => {
    const watching = (kind: 'file' | 'feature' | 'ticket', stored: string): ProbeEntry => ({
      stored: { [stored]: TICKET_TEXT },
      callers: ['recipient'],
      async call({ files, environment, entry }) {
        const { read } = projectEvents(environment, files, { head: async () => ({ reason: 'no-commit' }) } as never)
        const states = [entry(stored), entry('ablage/issues/fehlt.md')].map((path) => read({ kind, path } as never))
        const [there, missing] = await Promise.all(states)
        // Dass es eine Datei mit Zugangsdaten gibt, darf er sagen (agenten-zugriff/73).
        return there === missing ? 'gleich' : SECRET_NAME
      }
    })
    for (const kind of ['file', 'feature', 'ticket'] as const)
      expect(await probe(watching(kind, `ablage/issues/01-${SECRET_NAME}.md`))).toEqual([])
  })
})

describe('Vermerk des Autopiloten an der Laufgrenze', () => {
  it('schreibt nicht über einen Verweis im Worktree in den Datenordner', LIMIT, async () => {
    const entry: ProbeEntry = {
      stored: { [TICKET]: TICKET_TEXT },
      ...{ situations: ['inside', 'link'], callers: ['recipient'] },
      call: ({ files, environment }) => noteLimit(files, environment, TICKET, 5)
    }
    expect(await probe(entry)).toEqual([])
  })
})
