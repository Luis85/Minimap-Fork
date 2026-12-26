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
