import type { OperationRow, gateOver } from './data-folder-operations'
import { SECRET_NAME, SECRET_TEXT } from './data-folder-world'

/** Eine frühere Werkzeugausgabe bleibt privat. Nur ein zugelassener Dateiverweis erzeugt eine Textantwort. */
export function timelineRow(
  open: typeof gateOver,
  operation: 'sessions.timeline' | 'sessions.timeline-snapshot'
): OperationRow {
  const file = `bericht-${SECRET_NAME}.md`
  return {
    files: 'rule',
    probe: () => ({
      stored: { [file]: SECRET_TEXT },
      callers: ['minimap-agent', 'external'],
      async call(world, caller) {
        if (caller !== 'minimap-agent' && caller !== 'external') throw Error(caller)
        const { answer, readers } = open(world)
        const path = world.entry(file)
        readers.request.subject = path
        readers.request.change.preview = SECRET_TEXT
        readers.events.push({
          kind: 'tool',
          sequence: 1,
          runId: 'run',
          tool: {
            actionId: 'a',
            action: 'read',
            status: 'completed',
            provenance: 'provider',
            target: path,
            output: { text: SECRET_TEXT, truncated: false },
            diff: { base: null, coverage: 'complete', text: SECRET_TEXT }
          }
        })
        const session = 's1'
        await answer('sessions.steer', { session, prompt: 'Hallo', references: [{ path }] }, caller)
        return answer(operation, { session }, caller)
      }
    })
  }
}

export function answerRow(open: typeof gateOver, succeeded: (result: unknown) => string): OperationRow {
  const file = `bericht-${SECRET_NAME}.md`
  return {
    files: 'rule',
    probe: () => ({
      stored: { [file]: SECRET_TEXT },
      callers: ['external'],
      async call(world) {
        const { answer, readers } = open(world)
        const subject = world.entry(file)
        readers.request.subject = subject
        const told = await answer('sessions.answer', {
          session: 's1',
          runId: 'run',
          requestId: 'r',
          actionId: 'a',
          subject,
          decision: 'approve'
        })
        return [told, succeeded(told.answer)]
      }
    })
  }
}
