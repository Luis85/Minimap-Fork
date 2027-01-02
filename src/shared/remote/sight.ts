/**
 * Was ein Handy meldet, solange es Minimap zeigt (remote-control/252): die geöffnete Session, oder dass dort etwas anderes
 * steht. Kein Titel, kein Text, keine Angabe zum Gerät.
 */
import * as v from 'valibot'

/** So oft meldet sich eine sichtbare Seite. */
export const SIGHT_MS = 20_000
/** So lange gilt eine Meldung; zwei dürfen verloren gehen. */
export const SIGHT_LASTS_MS = 50_000

export const remoteSight = v.strictObject({
  /** Die Seite ist zu sehen, und der Nutzer teilt es mit; sonst gilt dort nichts mehr als offen. */
  shown: v.boolean(),
  /** Die geöffnete Session; ohne sie steht dort eine Liste oder eine andere Seite. */
  session: v.exactOptional(v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))),
  /** Wächst mit jeder Meldung (ms seit 1970 am Handy): Eine überholte ändert nichts mehr. */
  step: v.pipe(v.number(), v.safeInteger(), v.minValue(0))
})
export type RemoteSight = v.InferOutput<typeof remoteSight>
