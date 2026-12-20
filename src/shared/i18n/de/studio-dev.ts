import type { DevTargetProblem } from '../../studio/dev-browser'

/** Der Dev-Browser aus der Session (agent-driven-interactions/61). */
export const studioDev = {
  open: 'Dev-Browser öffnen',
  failed: 'Dev-Browser nicht geöffnet',
  reasons: {
    'no-prototype': 'kein Prototyp der Session',
    'ambiguous-prototype': 'mehrere Prototypen, im Studio wählen',
    'foreign-session': 'Prototyp einer anderen Session',
    'no-environment': 'keine Umgebung offen'
  } satisfies Record<DevTargetProblem, string>
}
