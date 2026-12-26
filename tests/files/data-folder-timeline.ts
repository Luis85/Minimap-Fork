import type { OperationRow, gateOver } from './data-folder-operations'
import { SECRET_NAME, SECRET_TEXT } from './data-folder-world'

/** Eine frühere Werkzeugausgabe bleibt privat. Nur ein zugelassener Dateiverweis erzeugt eine Textantwort. */
export function timelineRow(open: typeof gateOver): OperationRow {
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
        return answer('sessions.timeline', { session }, caller)
      }
    })
  }
}
