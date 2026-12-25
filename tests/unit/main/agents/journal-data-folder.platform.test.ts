/** Chats und Journal eines Agenten gehen in jeden Gedanken: Aus Minimaps Datenordner kommt nichts dazu (agenten-zugriff/65). */
import { expect, it } from 'vitest'
import { openAgentJournal } from '@src/main/agents/journal'
import { SECRET_NAME, SECRET_TEXT } from '@tests/files/data-folder-world'
import { probe } from '@tests/support/data-folder-probe'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

const settle = async () => {
  for (let turn = 0; turn < 400; turn++) await Promise.resolve()
}

it('besteht die gemeinsame Probe', { timeout: 60_000 }, async () => {
  const bench = agentBench()
  bench.runtime.environmentOpened(ROOT)
  await settle()
  bench.write('frage-1', SECRET_TEXT, 'chat-1')
  await settle()
  bench.turns.at(-1)?.finish(answer(SECRET_TEXT))
  await settle()
  bench.runtime.dispose()
  const [path, bytes] = [...bench.files.contents()].find(([name]) => name.endsWith('.jsonl'))!
  const [, , agent = '', , file = ''] = path.split('/')
  const leaks = await probe({
    stored: { [path]: new TextDecoder().decode(bytes) },
    callers: ['recipient'],
    // Ein Verweis auf dem Weg ist für das Journal schon selbst ein Grund; dort belegt die Lage nichts über die Regel.
    situations: ['inside'],
    async call({ files, environment }) {
      const journal = await openAgentJournal(files, environment, agent, file.replace('.jsonl', ''))
      return 'reason' in journal ? journal : [journal.world, SECRET_NAME]
    }
  })
  expect(leaks).toEqual([])
})
