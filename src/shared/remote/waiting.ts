import * as v from 'valibot'
import { excessReferenceCount } from '../sessions/native-context'
import { remoteMention } from './mentions'

/**
 * Warum wartende Nachrichten pausieren (remote-control/244, 251). `failed`: Zwei Läufe scheiterten nacheinander.
 * `blocked`: Der Chat nimmt sie gerade nicht an; sobald er es wieder kann, geht es von selbst weiter. `missing`: Ein
 * Eintrag, der mitgehen soll, ist nicht mehr da. `right`: Der Chat handelt ohne Rückfrage, und dem Gerät fehlt das Recht
 * für Freigaben.
 */
const remotePause = v.picklist(['failed', 'blocked', 'missing', 'right'])

const waitingMessage = v.object({
  id: v.string(),
  text: v.string(),
  images: v.optional(v.number()),
  files: v.optional(v.array(v.string())),
  mentions: v.optional(v.array(v.object({ ...remoteMention.entries, gone: v.optional(v.literal(true)) })))
})

/**
 * Nachrichten, die auf das Ende des Laufs warten (remote-control/64). `folder`: Sie warten nur noch darauf, dass der Ordner
 * frei wird (330). `unclear`: Ob die erste ankam, ist offen.
 */
export const remoteWaitingMessages = v.pipe(
  v.object({
    messages: v.array(waitingMessage),
    paused: v.optional(v.literal(true)),
    why: v.optional(remotePause),
    folder: v.optional(v.literal(true)),
    unclear: v.optional(v.literal(true)),
    /** Die erste Nachricht passt nach dem Ergänzen des Grundkontexts nicht mehr. */
    referenceCount: v.optional(excessReferenceCount)
  }),
  v.check(
    ({ referenceCount, paused, why, folder, unclear }) =>
      referenceCount === undefined || (!!paused && why === 'failed' && !folder && !unclear)
  )
)

/**
 * Eine Nachricht, die nicht mehr von selbst hinausgeht (remote-control/157). `off`: Die Freigabe endete. `restart`: Minimap
 * startete neu. `unclear`: Dabei ging sie gerade hinaus. `bare`: Ihre Bilder und Dateien sind weg, nur der Text ist noch da.
 */
export const remoteLapsed = v.object({
  ...waitingMessage.entries,
  why: v.picklist(['off', 'restart', 'unclear']),
  bare: v.optional(v.literal(true))
})
