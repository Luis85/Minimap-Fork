/**
 * Messwerte vom Handy, während die Tastatur auf- oder zugeht (remote-control/219): nur Zahlen, je Bild eine Reihe. Der
 * Rechner schreibt sie in sein Protokoll. Vorübergehend: Ist der Sprung des Kopfs behoben, kommt das wieder heraus.
 */
import * as v from 'valibot'

/** Was eine Reihe nennt, in dieser Folge: Zeit in ms, sonst CSS-Pixel. */
export const MOTION_FIELDS = [
  'at',
  'pageTop',
  'offsetTop',
  'visibleHeight',
  'innerHeight',
  'scrollY',
  /** Was `env(safe-area-inset-top)` meldet und welchen Rand der Rahmen daraus macht. */
  'safeTop',
  'frameBorder',
  'frameTop',
  'frameHeight',
  'headTop',
  'headHeight',
  'fieldTop',
  'fieldBottom'
] as const

/** Gut eine Sekunde, auch bei 120 Bildern. */
export const MOTION_FRAMES = 160

const size = v.pipe(v.number(), v.finite())
const causes = ['opens', 'closes'] as const
const reports = ['resize', 'pan', 'scroll'] as const

export const remoteMotion = v.strictObject({
  cause: v.picklist(causes),
  /** Vom Homescreen geöffnet; `still`: „Bewegung reduzieren“ ist an. */
  installed: v.boolean(),
  still: v.boolean(),
  width: size,
  screen: size,
  frames: v.pipe(v.array(v.pipe(v.array(size), v.length(MOTION_FIELDS.length))), v.maxLength(MOTION_FRAMES)),
  /** Wann Safari etwas meldete. */
  reports: v.pipe(v.array(v.strictObject({ at: size, kind: v.picklist(reports) })), v.maxLength(MOTION_FRAMES))
})
export type RemoteMotion = v.InferOutput<typeof remoteMotion>
