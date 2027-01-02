/**
 * Anwendungsfall „Engpässe finden“ (remote-control/361): eine Aufzeichnung in der laufenden App starten, beenden und
 * lesen. Das Ergebnis nennt je Vorgang, wie oft er lief und wie viel Zeit er kostete. Rein.
 *
 * Es enthält nur Namen aus dem Code und Zahlen. Darum gilt es für den ganzen Prozess, ohne etwas über andere Projekte
 * zu verraten. Keines ist ein eigenes MCP-Werkzeug; ein Agent ruft sie über `call-operation`.
 */
import * as v from 'valibot'
import { defineOperation } from '../define-operation'

const MOST_MINUTES = 10

const recordingSchema = v.strictObject({
  state: v.picklist(['recording', 'ended']),
  elapsedMs: v.number(),
  /** Nach dieser Zeit endet sie von selbst. */
  limitMs: v.number(),
  /** Rechenzeit des Hauptthreads während der Aufzeichnung. */
  threadCpuMs: v.number(),
  /** Davon am Stück in benannten Vorgängen, jede Zeit einmal. */
  namedMs: v.number(),
  /** Der Rest: Arbeit ohne Namen und das, was ein Vorgang nach seinem ersten Warten rechnet. */
  unnamedMs: v.number(),
  /** Nach Gesamtzeit, die längste zuerst. */
  operations: v.array(
    v.strictObject({
      name: v.string(),
      count: v.number(),
      /** Vom Beginn bis zum Ende, mit Warten; gleichzeitige Läufe zählen jeder für sich. */
      totalMs: v.number(),
      /** Bis zum ersten Warten am Stück auf dem Hauptthread. */
      onThreadMs: v.number(),
      medianMs: v.number(),
      p90Ms: v.number(),
      longestMs: v.number(),
      errors: v.number(),
      /** In welchem benannten Vorgang er begann, nach Gesamtzeit; was ohne einen lief, fehlt. */
      callers: v.array(v.strictObject({ name: v.string(), count: v.number(), totalMs: v.number() }))
    })
  ),
  /**
   * Erst im Ergebnis: Welche Funktionen des Hauptthreads rechneten, aus Stichproben. `ownMs`: in der Funktion selbst;
   * `totalMs`: samt allem, was sie aufrief. Zuerst die nach `totalMs`, dann die übrigen nach `ownMs`.
   */
  hotSpots: v.exactOptional(v.array(v.strictObject({ name: v.string(), ownMs: v.number(), totalMs: v.number() }))),
  /** Weitere Vorgänge, die nicht mehr in der Liste stehen. */
  more: v.number(),
  /** Läufe, für deren Namen kein Platz mehr war. */
  dropped: v.number(),
  /** Vorgänge, die noch laufen, mit ihrer bisherigen Zeit. */
  running: v.array(v.strictObject({ name: v.string(), ms: v.number() })),
  /** Wann der Hauptthread nicht rechtzeitig antwortete, die längsten mit den Vorgängen dabei. */
  stalls: v.strictObject({
    count: v.number(),
    totalMs: v.number(),
    longest: v.array(v.strictObject({ ms: v.number(), during: v.array(v.string()) }))
  })
})

/** Stand oder Ergebnis einer Aufzeichnung. */
export type PerformanceRecording = v.InferOutput<typeof recordingSchema>

const useCase = 'find-what-is-slow'
const CONTENT =
  'It holds only names of operations and functions from the code and numbers, never content, paths or project names. '

export const coreStartRecording = defineOperation({
  id: 'core.start-recording',
  useCase,
  access: 'control',
  effect: 'write',
  idempotent: false,
  needsApp: true,
  input: v.object({
    minutes: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MOST_MINUTES)), MOST_MINUTES)
  }),
  output: recordingSchema,
  reasons: { 'already-recording': 'conflict' },
  description:
    'Start measuring what keeps the running Minimap busy. Use the app, then call core.stop-recording for the ranking. ' +
    `It ends by itself after the given minutes, at most ${MOST_MINUTES}, and replaces the previous result. ${CONTENT}` +
    'already-recording: one is running; read it with core.recording or stop it.'
})

export const coreStopRecording = defineOperation({
  id: 'core.stop-recording',
  useCase,
  access: 'control',
  effect: 'write',
  idempotent: false,
  needsApp: true,
  input: v.object({}),
  output: recordingSchema,
  reasons: { 'no-recording': 'absent' },
  description:
    'Stop the running measurement and get the ranking: per operation how often it ran, total, median, 90th percentile ' +
    `and longest time in milliseconds, its errors and which operations called it, plus stalls of the main process and the functions that used its time (hotSpots). ${CONTENT}` +
    'no-recording: none is running; core.recording still has the last result.'
})

export const coreRecording = defineOperation({
  id: 'core.recording',
  useCase,
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: v.object({}),
  output: recordingSchema,
  reasons: { 'no-recording': 'absent' },
  description:
    'The running measurement so far, or the result of the last one: the operations of Minimap by total time, stalls ' +
    `of the main process and the time no operation accounts for. ${CONTENT}` +
    'no-recording: nothing was recorded since Minimap started.'
})
