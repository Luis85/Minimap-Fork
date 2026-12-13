import type { SavedDraft } from '../../../shared/sessions/native-draft'
import type { Draft } from './native-queue'

export function emptyComposer(draft: Draft) {
  return (
    !draft.text && !draft.references.length && !draft.quote && !draft.collisions.length && !draft.attachments.length
  )
}
export function snapshotDraft(draft: Draft): Omit<SavedDraft, 'revision'> {
  const { text, quote, references, options, queue } = draft
  return {
    text,
    quote,
    ...(draft.plan ? { plan: { ...draft.plan, steps: draft.plan.steps.map((step) => ({ ...step })) } } : {}),
    ...(draft.planning ? { planning: true } : {}),
    references: references.map((item) => ({ ...item })),
    ...(options ? { options: { model: options.model, effort: options.effort, profile: 'read-only' } } : {}),
    items: queue.items.map(({ text, quote, references, id, options }) => ({
      id,
      text,
      quote,
      options: { ...options },
      references: references.map((item) => ({ ...item }))
    }))
  }
}

// Die nachgeladene Modellauswahl allein macht den Entwurf nicht zu einer neuen Fassung.
export function draftContent({ text, quote, references, items, plan, planning }: Omit<SavedDraft, 'revision'>) {
  return JSON.stringify([
    text,
    quote,
    references,
    items.map((row) => [row.id, row.text, row.quote, row.references, row.options]),
    plan,
    planning
  ])
}
export function restoreComposer(draft: Draft, data: SavedDraft) {
  draft.text = data.text
  draft.quote = data.quote
  draft.references = data.references
  draft.attachments = []
  draft.collisions = []
  if (data.options) draft.options = { model: data.options.model, effort: data.options.effort, profile: 'read-only' }
}
export function restoreDraft(draft: Draft, data: SavedDraft, sent: Set<string>) {
  const local = draft.queue.items.filter((item) => !sent.has(item.id))
  const ids = new Set(local.map((item) => item.id))
  draft.queue.items = [
    ...local,
    ...data.items
      .filter((item) => !ids.has(item.id) && !sent.has(item.id))
      .map((item) => ({ ...item, attachments: [] }))
  ]
  draft.queue.waiting = null
  draft.plan = data.plan
  draft.planning = !!data.planning && !data.plan
  if (emptyComposer(draft)) {
    restoreComposer(draft, data)
    return false
  }
  if (!data.text && !data.quote && !data.references.length) return false
  return (
    draft.text !== data.text ||
    draft.quote !== data.quote ||
    JSON.stringify(draft.references) !== JSON.stringify(data.references)
  )
}
