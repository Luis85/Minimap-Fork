import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { fakeAutopilotQuestionRuns } from '@tests/fakes/autopilot-questions'

it('hält den Grund einer abgewiesenen Fortsetzung am Lauf fest, und der Lauf bleibt änderbar (cli-aufrufe/53)', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'minimap-frage-'))
  try {
    const root = absolutePath('/w')
    const run = {
      ticket: 't.md',
      startedAt: 1,
      checkout: null,
      cwd: root,
      sessionId: '9619764f-f1d9-4cd7-b875-572bc7b69a48',
      actor: 'a',
      threadId: 'faden',
      questionId: 'frage',
      phase: 'resuming'
    }
    await writeFile(join(directory, 'inbox-autopilot-run.json'), JSON.stringify({ root, run }))
    const runs = fakeAutopilotQuestionRuns(directory)
    expect(
      await runs.update(root, (await runs.find(root, 'frage'))!, { phase: 'uncertain', failure: 'too-large' })
    ).toBe(true)
    const stored = await runs.find(root, 'frage')
    expect(stored).toMatchObject({ phase: 'uncertain', failure: 'too-large' })
    expect(await runs.update(root, stored!, { phase: 'resumed' })).toBe(true)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
