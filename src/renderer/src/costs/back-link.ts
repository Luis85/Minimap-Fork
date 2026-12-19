/**
 * Der Zurück-Link einer Kostenseite (kosten/06, 07): Er führt dorthin, woher man
 * kam (der vorige Eintrag im Verlauf), und nennt es; ohne Verlauf eine Ebene
 * hinauf, von der Übersicht zu den Sessions.
 */
import type { View } from '../frame/view-history'
import { m } from '../composables/use-i18n'

const LABELS: Partial<Record<View['kind'], () => string>> = {
  grid: () => m().sessionDialogs.lists.grid,
  worktree: () => m().sessionDialogs.lists.grid,
  features: () => m().workflow.features.title,
  board: () => m().workflow.features.title,
  costs: () => m().costs.title
}

export interface BackLink {
  label: string
  /** `true`: Zurück im Verlauf; sonst eine Ebene hinauf (zu den Sessions). */
  history: boolean
}

export function costsBackLink(previous: View | undefined): BackLink {
  if (!previous) return { label: m().sessionDialogs.lists.grid, history: false }
  return { label: LABELS[previous.kind]?.() ?? m().costs.page.back, history: true }
}
