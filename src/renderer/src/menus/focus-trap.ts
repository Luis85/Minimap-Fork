/** Was in einem Popup den Fokus nehmen kann, in der Reihenfolge des Dokuments. */
const FOCUSABLE = 'button:not(:disabled), [tabindex="0"]'

/**
 * Tab bleibt im Popup: Vom letzten Ziel geht es zum ersten und umgekehrt; liegt der Fokus
 * draußen oder auf dem Popup selbst, kommt er an den Rand, in dessen Richtung man geht.
 * Ohne Ziel bleibt der Fokus, wo er ist.
 */
export function trapTab(popup: HTMLElement | null | undefined, event: KeyboardEvent): void {
  const targets = [...(popup?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
  const [firstTarget] = targets
  const lastTarget = targets.at(-1)
  if (!firstTarget || !lastTarget) return event.preventDefault()
  const active = document.activeElement
  const inside = active instanceof HTMLElement && popup?.contains(active) === true && active !== popup
  if (inside && active !== (event.shiftKey ? firstTarget : lastTarget)) return
  event.preventDefault()
  ;(event.shiftKey ? lastTarget : firstTarget).focus({ preventScroll: true })
}
