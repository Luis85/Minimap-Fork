/** Gemeinsame Rollen für Einrichtung und Oberflächen. Texte holt die jeweilige Sprache aus inboxProfile. */
export const profilePresets = {
  architecture: ['architect', 'architecture'],
  review: ['reviewer', 'review'],
  test: ['tester', 'test'],
  implementation: ['implementer', 'implementation'],
  research: ['researcher', 'research'],
  documentation: ['writer', 'documentation'],
  coordination: ['coordinator', 'coordination']
} as const
export type ProfilePreset = keyof typeof profilePresets

export function presetRights(id: ProfilePreset) {
  return id === 'implementation' || id === 'documentation' ? 'edit' : 'read-only'
}
