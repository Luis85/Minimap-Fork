import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { Direction } from '../../../shared/work-contexts/exchange-compare'
import type { CompareRow, ImportOutcome, ImportPreview } from '../../../shared/work-contexts/exchange-import'
import type { WorkContextAccess } from '../../../shared/work-contexts/model'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import {
  choose,
  decisionsFor,
  emptyDecisions,
  type Choice,
  type DecisionState
} from '../work-contexts/exchange-decisions'

type Problem = Exclude<WorkContextAccess<never>, { value: never }>
const unusable = { reason: 'storage' } as const

/**
 * Der Abgleich der Austauschfassung im Fenster (M15, Ticket 68): Import-Vorschau und Entscheidungen beider
 * Richtungen. Die Vorschau rechnet der Hauptprozess; bestätigt wird nur die gezeigte mit ihrer Bindung.
 * Ändern sich Inhalt, Rechte, Struktur oder Zustand des Stands, verschwindet die Vorschau mit ihren Inhalten
 * und gilt als veraltet; Entscheidungen und Kombinationstexte bleiben, bis der Nutzer bestätigt oder den
 * Stand wechselt. Abbrechen schließt nur die Vorschau.
 */
export const useWorkContextExchangeReconcileStore = defineStore('work-context-exchange-reconcile', () => {
  const id = ref<string>()
  const checkoutId = ref<string>()
  const preview = shallowRef<ImportPreview | null>(null)
  const outcome = shallowRef<ImportOutcome | null>(null)
  const problem = shallowRef<Problem | null>(null)
  const stale = ref(false)
  const busy = ref(false)
  const decisions = shallowRef<Record<Direction, DecisionState>>({ import: emptyDecisions(), export: emptyDecisions() })
  /** Ein wiederholter Versuch derselben Bestätigung wirkt einmal; nach einer Übernahme beginnt ein neuer. */
  let operationId = crypto.randomUUID()

  function open(context: string, target: string | undefined): void {
    if (id.value === context && checkoutId.value === target) return
    id.value = context
    checkoutId.value = target
    preview.value = null
    outcome.value = null
    problem.value = null
    stale.value = false
    decisions.value = { import: emptyDecisions(), export: emptyDecisions() }
    operationId = crypto.randomUUID()
  }

  async function check(): Promise<void> {
    const context = id.value
    const target = checkoutId.value
    if (!context || !target) return
    busy.value = true
    outcome.value = null
    try {
      const reply = await api.workContextExchange
        .importPreview({ id: context, checkoutId: target })
        .catch(() => unusable)
      if (id.value !== context || checkoutId.value !== target) return
      preview.value = 'value' in reply ? reply.value : null
      problem.value = 'value' in reply ? null : reply
      stale.value = false
    } finally {
      busy.value = false
    }
  }

  function decide(direction: Direction, item: CompareRow, choice: Choice): void {
    decisions.value = { ...decisions.value, [direction]: choose(decisions.value[direction], item, choice) }
  }

  function combine(direction: Direction, key: string, text: string): void {
    const state = decisions.value[direction]
    decisions.value = { ...decisions.value, [direction]: { ...state, texts: { ...state.texts, [key]: text } } }
  }

  /** Die Entscheidungen des Exports für `write` (Ticket 68). */
  const exportDecisions = (items: readonly CompareRow[]) => decisionsFor(items, decisions.value.export, 'export')

  /** Übernimmt genau die gezeigte Vorschau mit den Entscheidungen. */
  async function apply(): Promise<void> {
    const context = id.value
    const target = checkoutId.value
    const shown = preview.value
    if (!context || !target || !shown) return
    busy.value = true
    try {
      const chosen = decisionsFor(shown.items, decisions.value.import, 'import')
      const input = { id: context, checkoutId: target, operationId, decisions: chosen, expect: shown.expect }
      const reply = await api.workContextExchange.importApply(input).catch(() => unusable)
      if (id.value !== context) return
      preview.value = null
      outcome.value = 'value' in reply ? reply.value : null
      problem.value = 'value' in reply ? null : reply
      if ('value' in reply && reply.value.kind === 'imported') {
        decisions.value = { ...decisions.value, import: emptyDecisions() }
        operationId = crypto.randomUUID()
      }
    } finally {
      busy.value = false
    }
  }

  function cancel(): void {
    preview.value = null
  }

  /** Nach einem erfolgreichen Export gelten die Entscheidungen des Exports als erledigt. */
  function exported(): void {
    decisions.value = { ...decisions.value, export: emptyDecisions() }
  }

  const drop = (changed: string) => {
    if (changed !== id.value || !preview.value) return
    preview.value = null
    stale.value = true
  }
  const follow = followOnce(() => [
    api.workContexts.onChanged(({ id: changed }) => drop(changed)),
    api.workContexts.onAccessChanged(({ id: changed }) => drop(changed)),
    api.workContexts.onStructureChanged(({ id: changed }) => drop(changed)),
    api.workContexts.onLifecycleChanged(({ id: changed }) => drop(changed))
  ])

  return {
    id,
    checkoutId,
    preview,
    outcome,
    problem,
    stale,
    busy,
    decisions,
    open,
    check,
    decide,
    combine,
    exportDecisions,
    apply,
    cancel,
    exported,
    follow
  }
})
