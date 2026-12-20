/**
 * Die Namen der Fähigkeiten des Kerns (erweiterungen/26): schlank, ohne Schemas. Manifest, Daten einer Erweiterung
 * (`capabilities` in `definePlugin`) und Register lesen nur dies; Schnittstellen stehen in den Dateien daneben.
 *
 * Der Katalog ist geschlossen und gehört dem Kern. Ein Name darf einen Namensraum `<id>.<name>` tragen, wenn nur
 * diese Kern-Erweiterung die Fähigkeit liest (geplant: `design-studio.tabs`, erweiterungen/36); Nutzer-Erweiterungen
 * erklären keine eigenen (erweiterungen/38).
 */
export const CAPABILITY_NAMES = ['message-delivery', 'agent-directory', 'worktree-view', 'review-threads'] as const

export type CapabilityName = (typeof CAPABILITY_NAMES)[number]

/**
 * Wer anbieten darf: `any` Kern und Nutzer, `core` nur `origin: 'core'`. Haupt-Fähigkeiten sind `core`, bis der
 * Erweiterungs-Host sie tragen kann (erweiterungen/35); jede Öffnung ist eine eigene Entscheidung.
 */
export const OFFERED_BY = {
  'message-delivery': 'core',
  'agent-directory': 'any',
  'worktree-view': 'any',
  // Nur Kern, auch nach erweiterungen/35 (erweiterungen/27, Entscheidung 5).
  'review-threads': 'core'
} as const satisfies Readonly<Record<CapabilityName, 'any' | 'core'>>

export const isCapabilityName = (name: string): name is CapabilityName =>
  (CAPABILITY_NAMES as readonly string[]).includes(name)

/** Ob eine Nutzer-Erweiterung diese Fähigkeit anbieten darf: bekannt und für alle offen. */
export const userMayOffer = (name: string): boolean => isCapabilityName(name) && OFFERED_BY[name] === 'any'
