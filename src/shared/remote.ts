import * as v from 'valibot'
import { sessionStatuses, type HistoryEntry } from './session'

const uuid = v.pipe(v.string(), v.uuid())
const device = v.strictObject({ id: uuid, name: v.string(), until: v.number(), control: v.boolean() })
export const remoteSettings = v.strictObject({
  enabled: v.boolean(),
  inspect: v.optional(v.boolean()),
  forget: v.optional(v.boolean()),
  invite: v.optional(v.boolean()),
  device: v.optional(uuid),
  control: v.optional(v.boolean())
})
export type RemoteSettings = v.InferOutput<typeof remoteSettings>
const remoteDetails = v.strictObject({
  devices: v.array(device),
  fingerprint: v.string(),
  custom: v.boolean(),
  firewall: v.picklist(['blocked', 'unknown', 'no-match']),
  checked: v.boolean()
})
export type RemoteDetails = v.InferOutput<typeof remoteDetails>
export const remoteInfo = v.strictObject({
  url: v.string(),
  code: v.string(),
  remembered: v.boolean(),
  details: v.optional(remoteDetails)
})
export type RemoteInfo = v.InferOutput<typeof remoteInfo>
const target = { id: uuid, sequence: v.pipe(v.number(), v.safeInteger(), v.minValue(0)) }
const text = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(4000))
export const remoteCommand = v.strictObject({ ...target, prompt: text })
const request = { ...target, requestId: v.string(), actionId: v.string(), runId: v.string() }
export const remoteAction = v.variant('decision', [
  v.strictObject({ ...request, decision: v.picklist(['approve', 'deny']) }),
  v.strictObject({ ...request, decision: v.literal('reply'), text }),
  v.strictObject({
    ...target,
    decision: v.literal('key'),
    key: v.picklist(['up', 'down', 'left', 'right', 'enter', 'escape', 'tab', 'backspace', 'interrupt'])
  }),
  v.strictObject({
    ...target,
    decision: v.literal('type'),
    text: v.pipe(
      v.string(),
      v.nonEmpty(),
      v.maxLength(1000),
      v.check((value) => !/[\p{Cc}]/u.test(value))
    )
  })
])
export type RemoteAction = v.InferOutput<typeof remoteAction>

// Was der Rechner dem Handy zeigt. Die Handyseite liest es mit diesen Schemas; mehr Felder lässt sie fallen.
const status = v.picklist(sessionStatuses)
/** Was Zeile und geöffnete Session teilen. */
const sessionState = {
  /** Wo sie läuft; fehlt, solange es nicht feststeht. */
  place: v.optional(v.picklist(['chat', 'terminal', 'external', 'background', 'vscode', 'desktop'])),
  /** Ihr Projekt ist in keinem Fenster offen: Der Rechner nimmt für sie nichts an. */
  closed: v.optional(v.literal(true)),
  /** Worauf sie wartet und bis wann ihr Limit gilt, wie in `Session`. */
  waitingFor: v.optional(v.string()),
  limitUntil: v.optional(v.number())
}
const remoteRow = v.object({
  id: v.string(),
  title: v.string(),
  project: v.string(),
  provider: v.string(),
  status,
  kind: v.picklist(['native', 'terminal']),
  ...sessionState,
  /** So lange liegt ihre letzte Aktivität zurück, in Millisekunden. */
  quietMs: v.optional(v.pipe(v.number(), v.minValue(0)))
})
export type RemoteRow = v.InferOutput<typeof remoteRow>
export const remoteRows = v.array(remoteRow)

/** Der sichtbare Bildschirm eines verbundenen Terminals mit der Schreibmarke. */
const remoteFrame = v.object({
  lines: v.array(v.string()),
  row: v.number(),
  column: v.number(),
  interactive: v.boolean()
})
export type RemoteFrame = v.InferOutput<typeof remoteFrame>

/** Eine offene Anfrage des Agenten. `preview`: der neue Inhalt (`write`) oder „- alt“ und „+ neu“ je Zeile. */
const remoteRequest = v.object({
  requestId: v.string(),
  actionId: v.string(),
  runId: v.string(),
  kind: v.picklist(['question', 'command', 'file', 'tool']),
  subject: v.string(),
  canApprove: v.boolean(),
  change: v.optional(v.object({ operation: v.picklist(['write', 'edit', 'replaceAll']), preview: v.string() })),
  choices: v.optional(v.array(v.string()))
})
export type RemoteRequest = v.InferOutput<typeof remoteRequest>

const remoteTurn = v.object({ prompt: v.string(), answer: v.string() })
export type RemoteTurn = v.InferOutput<typeof remoteTurn>

/** Ein Eintrag wie in der Leseansicht der App (`HistoryEntry`). */
const historyEntry: v.GenericSchema<unknown, HistoryEntry> = v.variant('kind', [
  v.object({ kind: v.literal('message'), role: v.picklist(['user', 'assistant']), text: v.string() }),
  v.object({
    kind: v.literal('tool'),
    name: v.string(),
    subagent: v.boolean(),
    target: v.optional(v.string()),
    questions: v.optional(
      v.array(
        v.object({
          question: v.string(),
          options: v.array(v.object({ label: v.string(), description: v.optional(v.string()) }))
        })
      )
    )
  })
])
/** Ein Ausschnitt des Verlaufs. `from` ist die Stelle des ersten Eintrags; davor steht Älteres, wenn sie nicht 0 ist. */
export const remoteHistory = v.object({
  from: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
  entries: v.array(historyEntry)
})
export type RemoteHistory = v.InferOutput<typeof remoteHistory>

export const remoteView = v.object({
  sequence: v.number(),
  status,
  turns: v.array(remoteTurn),
  writable: v.boolean(),
  // Wie in der Zeile; gilt, auch wenn die Liste gerade nicht mitliest.
  ...sessionState,
  /** Das Ende des Verlaufs, wenn das Handy die Session nur liest; `turns` ist dann leer. */
  history: v.optional(remoteHistory),
  terminal: v.optional(remoteFrame),
  requests: v.optional(v.array(remoteRequest)),
  /** Ob dieses Gerät Freigaben erteilen und Terminals bedienen darf; der Server setzt es je Gerät. */
  control: v.optional(v.boolean())
})
export type RemoteView = v.InferOutput<typeof remoteView>
