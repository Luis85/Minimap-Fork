/**
 * Warum die Operationen der Workflow-Läufe etwas ablehnen, je mit seiner Klasse (workflow-board/88 bis 91): Derselbe Grund
 * hat im ganzen Katalog eine Klasse, darum stehen die gemeinsamen hier. Rein.
 */

/** Warum es für eine Fassung keinen Wirkungsplan gibt oder das Register der Rechte nicht weiterhilft. */
export const planReasons = {
  unavailable: 'other',
  changed: 'conflict',
  denied: 'other',
  profile: 'other',
  target: 'other',
  sensitive: 'other'
} as const

/** Warum ein neuer Lauf nicht beginnt; keiner davon hinterlässt einen. */
export const startReasons = {
  ...planReasons,
  inputs: 'other',
  corrupt: 'other',
  'invalid-definition': 'other',
  'invalid-state': 'other'
} as const

/** Warum sich ein Lauf nicht steuern lässt; Lauf und Journal sind dann, wie sie waren. */
export const steerReasons = {
  missing: 'absent',
  conflict: 'conflict',
  stale: 'conflict',
  corrupt: 'other',
  unavailable: planReasons.unavailable,
  sensitive: planReasons.sensitive,
  'invalid-transition': 'other',
  'invalid-definition': startReasons['invalid-definition'],
  'invalid-state': startReasons['invalid-state']
} as const

/** Eine Wirkung ist noch offen: unterwegs, oder ungewiss und nicht abgeglichen. */
export const openEffectReasons = { 'effect-pending': 'other', 'unsafe-restart': 'other' } as const

/** Der Lauf bräuchte sein Ticket wieder, und jemand hält es. */
export const ticketReasons = { held: 'other', 'ticket-remote': 'other', 'ticket-unknown': 'other' } as const
