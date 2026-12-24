/**
 * Der Zustand des Dialogs „Autopilot einrichten“ (workflows/76). Er zeigt die Rechte, bevor jemand einschaltet; braucht
 * die veröffentlichte Fassung andere, zeigt er sie und wartet auf den nächsten Klick.
 */
import { computed, ref, shallowRef } from 'vue'
import type { AutopilotTemplate } from '../../../shared/workflows/autopilot-template'
import type { WorkflowDefinition } from '../../../shared/workflows/model'
import type { AutopilotProposal } from '../../../shared/workflows/autopilots/proposal'
import { usableWorkflows } from '../../../shared/workflows/autopilots/library'
import { newestPublished } from '../../../shared/workflows/newest-version'
import { useAutopilotProposal } from './use-autopilot-proposal'
import type { Trigger } from '../../../shared/workflows/triggers'
import { api } from '../app/api'
import { useWorkflowAutopilotsStore } from '../stores/workflow-autopilots'
import { useWorkflowsStore } from '../stores/workflows'
import { missingFields, patchTrigger, withInputs } from '../../../shared/workflows/autopilots/form'
import type { Autopilot } from '../../../shared/workflows/autopilots/list'
import { liveRights, plannedRights, type ShownRight } from '../workflows/autopilots/rights'
import { withAgent } from '../../../shared/workflows/autopilots/agent'
import type { SetupOutcome, SetupProblem } from '../workflows/autopilots/setup'
import { triggerOf } from '../../../shared/workflows/triggers'

/**
 * Ein vorhandener Autopilot, der Vorschlag eines Agenten (mit seiner Vorlage, wenn er eine nennt), eine Vorlage oder
 * nichts davon: ein eigener aus einem Workflow.
 */
export interface AutopilotSubject {
  readonly autopilot?: Autopilot
  readonly template?: AutopilotTemplate
  readonly proposal?: AutopilotProposal
}

/** Der Wert der Vorlage in der Auswahl des Workflows; keine Kennung enthält Leerzeichen. */
const TEMPLATE = 'template '
const FIRST: Trigger = { kind: 'event', event: 'ticket.moved' }

/** Womit der Dialog öffnet: der Autopilot, sonst der Vorschlag, sonst die Vorlage. */
function opening({ autopilot, template, proposal }: AutopilotSubject) {
  const own = template && { name: template.name, trigger: triggerOf(template.definition) }
  const shown = autopilot
    ? { name: autopilot.entry.name, trigger: autopilot.trigger, parallel: autopilot.activation?.parallel }
    : { ...own, ...proposal }
  const workflow = proposal?.source.kind === 'workflow' ? proposal.source.id : ''
  return {
    name: shown.name ?? '',
    trigger: shown.trigger ?? FIRST,
    parallel: shown.parallel ?? 1,
    source: autopilot?.id ?? (template ? TEMPLATE : workflow)
  }
}

export function useAutopilotForm(subject: AutopilotSubject) {
  const { autopilot, template, proposal: proposed } = subject
  const start = opening(subject)
  const store = useWorkflowAutopilotsStore()
  const library = useWorkflowsStore()
  const id = ref(autopilot?.id)
  const existing = computed(() => store.rows.find((row) => row.id === id.value))
  const name = ref(start.name)
  const trigger = shallowRef<Trigger>(start.trigger)
  const chosen = ref('')
  const parallel = ref(start.parallel)
  const source = shallowRef<WorkflowDefinition>()
  const rights = shallowRef<readonly ShownRight[]>([])
  const problem = shallowRef<SetupProblem>()

  const proposal = useAutopilotProposal(proposed, id, problem)

  const options = computed(() => {
    const workflows = usableWorkflows(library.listing.items).map((entry) => ({ value: entry.id, label: entry.name }))
    return template ? [{ value: TEMPLATE, label: template.name }, ...workflows] : workflows
  })
  const missing = computed(() => (source.value ? missingFields({ trigger: trigger.value, source: source.value }) : []))
  /** Was noch auszufüllen ist, bevor der Knopf geht; jeden anderen Grund nennt die Meldung. */
  const open = computed(() => {
    if (!chosen.value) return options.value.length ? 'workflow' : 'none'
    return name.value.trim() ? undefined : 'name'
  })
  const ready = computed(
    () => !store.busy && !proposal.outdated.value && !open.value && !!source.value && !missing.value.length
  )

  function use(definition: WorkflowDefinition, shown: readonly ShownRight[]) {
    source.value = definition
    rights.value = shown
    trigger.value = withInputs(trigger.value, definition)
  }

  /** Liest die gewählte Fassung und was sie darf; eine spätere Wahl geht vor. */
  async function read(value: string) {
    const entry = newestPublished(library.listing.items, value)
    if (!entry?.version) {
      problem.value = { kind: 'unpublished' }
      return
    }
    const { file, version } = entry
    const [doc, live] = await Promise.all([
      api.workflows.open({ file }),
      api.workflowRuns.preview({ id: value, version, file })
    ])
    if (chosen.value !== value) return
    if ('reason' in doc) problem.value = { kind: 'library', problem: doc }
    else if ('reason' in live) problem.value = { kind: 'run', reason: live.reason }
    else use(doc.definition, liveRights(live))
  }

  /** Eine Vorlage nennt den Anbieter, mit dem sie startet, bevor jemand zustimmt; ohne einen startet sie nicht. */
  async function prepare(own: WorkflowDefinition) {
    const definition = withAgent(own, await api.workflowRuns.agents())
    if (chosen.value !== TEMPLATE) return
    if (definition) use(definition, plannedRights(definition))
    else problem.value = { kind: 'run', reason: 'unattended' }
  }

  async function choose(value: string) {
    chosen.value = value
    source.value = undefined
    rights.value = []
    problem.value = undefined
    if (!value) return
    const reading = template && value === TEMPLATE ? prepare(template.definition) : read(value)
    await reading.catch(() => (problem.value = { kind: 'run', reason: 'unavailable' }))
  }

  function patch(change: Record<string, unknown>) {
    trigger.value = withInputs(patchTrigger(trigger.value, change), source.value)
  }
  /** Eine Zuordnung von Hand bleibt, auch „Nicht zugeordnet“. */
  function assign(change: Record<string, unknown>) {
    trigger.value = patchTrigger(trigger.value, change)
  }

  function take(outcome: SetupOutcome): boolean {
    // Gibt es ihn schon, ändert der nächste Klick ihn und legt keinen zweiten an.
    id.value = outcome.id ?? id.value
    if (outcome.ok) return true
    problem.value = outcome.problem
    if (outcome.problem.kind === 'rights') rights.value = outcome.problem.rights
    return false
  }

  /** Einschalten oder Speichern; `true`, wenn der Autopilot jetzt läuft wie gezeigt. */
  async function submit(): Promise<boolean> {
    if (!ready.value || !source.value) return false
    problem.value = undefined
    const form = {
      name: name.value,
      trigger: trigger.value,
      source: source.value,
      parallel: parallel.value
    }
    const current = existing.value
    const done = take(
      current ? await store.change(current, form, rights.value) : await store.create(form, rights.value)
    )
    await proposal.settle()
    return done
  }

  async function remove(): Promise<boolean> {
    problem.value = undefined
    return existing.value ? take(await store.remove(existing.value)) : false
  }

  void choose(start.source)

  return {
    proposal,
    existing,
    name,
    trigger,
    chosen,
    parallel,
    source,
    rights,
    problem,
    options,
    missing,
    open,
    ready,
    choose,
    patch,
    assign,
    submit,
    remove
  }
}
