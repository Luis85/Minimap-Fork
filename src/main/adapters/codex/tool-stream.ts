import type { NativeToolCapture } from '../../ports/native-agent-provider'
import * as v from 'valibot'
import { actionId, type tool } from '../../../shared/sessions/native-values'
import { capturedOutput, toolEvents } from './tool-event'

type Tool = v.InferOutput<typeof tool>
type Live = { tool: Tool; raw: string; timer?: ReturnType<typeof setTimeout> }
const fragment = v.object({ itemId: actionId, delta: v.pipe(v.string(), v.nonEmpty()) })

const mcp = v.object({
  type: v.literal('mcpToolCall'),
  arguments: v.optional(v.unknown()),
  result: v.optional(v.unknown()),
  error: v.optional(v.unknown())
})

/** Nur die einzelne Meldung auswerten. Kein Puffern der Argumente bis zum Ende. */
function captureMcp(capture: NativeToolCapture | undefined, item: Tool, value: unknown, at: number) {
  if (!capture || item.action !== 'other') return
  const parsed = v.safeParse(mcp, value)
  if (!parsed.success) return
  const { arguments: input, result, error } = parsed.output
  capture({ actionId: item.actionId, at, input, result: result ?? error ?? undefined })
}

// Ein Lauf besitzt die Zuordnung. Erst der Abschluss bestätigt Status und Rückgabewert.
export function createToolStream(emit: (value: Tool) => void, ownServer = () => false, capture?: NativeToolCapture) {
  const running = new Map<string, Live>()
  const fileStarts = new Map<string, number>()
  function send(item: Tool) {
    emit({ ...item, observedAt: Date.now() })
  }
  function start(value: unknown) {
    for (const item of toolEvents(value, ownServer())) {
      if (item.action === 'file') {
        if (!fileStarts.has(item.actionId)) fileStarts.set(item.actionId, Date.now())
        send({ ...item, status: 'running', provenance: 'proposal' })
      } else if (!running.has(item.actionId)) {
        const observedAt = Date.now()
        const command: Tool = { ...item, status: 'running', observedAt }
        delete command.exitCode
        delete command.output
        delete command.durationMs
        running.set(item.actionId, { tool: command, raw: '' })
        emit(command)
        captureMcp(capture, command, value, observedAt)
      }
    }
  }
  function delta(value: unknown) {
    const read = v.safeParse(fragment, value)
    if (!read.success) return
    const entry = running.get(read.output.itemId)
    if (!entry || entry.tool.action !== 'command' || entry.raw.length > 65536) return
    const first = !entry.raw
    entry.raw = (entry.raw + read.output.delta).slice(0, 65537)
    const update = () => {
      delete entry.timer
      send({ ...entry.tool, output: capturedOutput(entry.raw) })
    }
    if (first) update()
    else entry.timer ??= setTimeout(update, 120)
  }
  function recordDuration(item: Tool, startTime: number | undefined, observedAt: number) {
    // Nur item/completed belegt ein Ende, auch ohne bekannten Ausgang (etwa bei webSearch).
    // Mehrere Dateien derselben Änderung zählen als ein Aufruf.
    const started = item.action === 'file' ? fileStarts.get(item.actionId) : startTime
    if (item.action === 'file') fileStarts.delete(item.actionId)
    if (item.durationMs === undefined && started !== undefined && observedAt >= started)
      item.durationMs = observedAt - started
  }
  function complete(value: unknown) {
    const observedAt = Date.now()
    for (const item of toolEvents(value, ownServer())) {
      const entry = running.get(item.actionId)
      recordDuration(item, entry?.tool.observedAt, observedAt)
      if (entry && item.action === entry.tool.action) {
        clearTimeout(entry.timer)
        running.delete(item.actionId)
        if (!item.output && entry.raw) item.output = capturedOutput(entry.raw)
        emit({ ...entry.tool, ...item, observedAt })
      } else emit({ ...item, observedAt })
      captureMcp(capture, item, value, entry?.tool.observedAt ?? observedAt)
    }
  }
  function end(interrupted: boolean) {
    for (const entry of running.values()) {
      clearTimeout(entry.timer)
      send({
        ...entry.tool,
        status: interrupted ? 'interrupted' : 'unknown',
        ...(entry.raw ? { output: capturedOutput(entry.raw) } : {})
      })
    }
    fileStarts.clear()
    running.clear()
  }
  return { start, delta, complete, end }
}
