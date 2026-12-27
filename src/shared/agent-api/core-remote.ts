/**
 * Geräte des Servers am Terminal von `minimap serve --remote` (remote-control/146): was Kern und CLI dafür austauschen.
 * Es geht über dieselben Pipes wie `core-events.ts`; an der Tür und im Netz gibt es keinen Rahmen dafür. Den Code nennt
 * nur dieses Ereignis, nie ein Protokoll. Rein: kein Node, kein Electron.
 */
import * as v from 'valibot'

const deviceId = v.pipe(v.string(), v.uuid())

/** `answer`: Freigaben beantworten und Eingaben in Terminals; `start`: Sessions starten. */
export const SERVED_RIGHTS = ['answer', 'start'] as const
export type ServedRight = (typeof SERVED_RIGHTS)[number]

const servedDevice = v.object({
  id: deviceId,
  name: v.pipe(v.string(), v.maxLength(60)),
  answer: v.boolean(),
  start: v.boolean()
})
export type ServedDevice = v.InferOutput<typeof servedDevice>

/**
 * Warum ein Auftrag nicht ganz gelang. `gone`: Das Gerät gibt es nicht mehr. `closed`: Die Freigabe ist zu Ende.
 * `not-granted`: Das Recht ließ sich nicht speichern und gilt nicht. `not-saved`: Der Entzug gilt, steht aber nicht in
 * der Datei; nach einem Neustart käme er zurück.
 */
const SERVED_PROBLEMS = ['gone', 'closed', 'not-granted', 'not-saved'] as const
export type ServedProblem = (typeof SERVED_PROBLEMS)[number]

export const servedOrder = v.variant('do', [
  v.strictObject({ do: v.literal('show') }),
  /** Öffnet eine neue Einladung; eine offene endet damit. */
  v.strictObject({ do: v.literal('pair') }),
  v.strictObject({ do: v.picklist(['allow', 'forbid']), device: deviceId, right: v.picklist(SERVED_RIGHTS) }),
  v.strictObject({ do: v.literal('remove'), device: deviceId })
])
export type ServedOrder = v.InferOutput<typeof servedOrder>

/** Der Stand der Freigabe. `code`: die offene Einladung; `fingerprint`: des Zertifikats, zum Vergleichen am Handy. */
const servedState = v.object({
  url: v.pipe(v.string(), v.maxLength(200)),
  fingerprint: v.pipe(v.string(), v.maxLength(120)),
  code: v.optional(v.pipe(v.string(), v.regex(/^\d{6}$/))),
  devices: v.pipe(v.array(servedDevice), v.maxLength(16))
})
export type ServedState = v.InferOutput<typeof servedState>

/** `to`: der Auftrag, auf den das die Antwort ist; ohne ihn änderte sich etwas von selbst. */
export const servedNews = v.object({
  event: v.literal('remote-state'),
  ...servedState.entries,
  to: v.optional(v.picklist(['show', 'pair', 'allow', 'forbid', 'remove'])),
  problem: v.optional(v.picklist(SERVED_PROBLEMS))
})
export type ServedNews = v.InferOutput<typeof servedNews>

type ServedCommand = ServedOrder['do'] | 'help'

/** Die Wörter dafür am Terminal, aus dem Katalog (`serve.remote` in `agent-cli.ts`). */
export interface ServedWords extends Readonly<
  Record<
    'always' | 'devices' | 'none' | 'unnamed' | 'paired' | 'address' | 'code' | 'fingerprint' | 'lasts' | 'unclear',
    string
  >
> {
  /** Was der Mensch tippt, je Befehl und je Recht. */
  readonly commands: Readonly<Record<ServedCommand, string>>
  readonly rights: Readonly<Record<ServedRight, string>>
  readonly rightNames: Readonly<Record<ServedRight, string>>
  readonly help: (commands: Record<string, string>, rights: Record<string, string>) => string
  readonly problems: Readonly<Record<ServedProblem, string>>
}
