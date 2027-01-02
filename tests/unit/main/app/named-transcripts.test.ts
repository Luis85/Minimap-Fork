/** Das Lesen der Sessions und Verläufe steht mit Namen in der Aufzeichnung (remote-control/361). */
import { expect, it, vi } from 'vitest'
import { namedTranscripts } from '@src/main/app/named-transcripts'
import { createMainThreadWatch } from '@src/main/diagnostics/main-thread'
import { fakeClaudeData, fakeTranscriptIndex } from '@tests/fakes/claude-data'
import { sid } from '@tests/fakes/session-id'

it('benennt Liste, einzelne Session und jedes Lesen aus einem Verlauf', async () => {
  const watch = createMainThreadWatch({ warn: vi.fn() })
  const { data } = fakeClaudeData({ transcripts: fakeTranscriptIndex() })
  const named = namedTranscripts(data, watch)
  watch.recording.start(1)
  await named.listSessions()
  await named.getSessionInfo(sid('eins'))
  const transcripts = await named.watchTranscripts(() => {})
  await transcripts.canReadSingle(sid('eins'))
  await transcripts.canReadSingle(sid('eins'))
  const read = JSON.stringify(watch.recording.read())
  for (const name of ['sessions-data.listSessions', 'sessions-data.getSessionInfo', 'transcripts.canReadSingle'])
    expect(read).toContain(`"${name}"`)
})
