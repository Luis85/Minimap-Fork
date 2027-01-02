/** Die Angaben der Erweiterung zur Sperre des Datenordners (agenten-zugriff/65). */
import { expect, it } from 'vitest'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { probe, untouchable, type ProbeEntry } from '@tests/files/data-folder-probe'
import { complete, gaps, only } from '@tests/files/data-folder-lines'
const LIMIT = { timeout: 60_000 }
const nowhere = (touched: string[]) => untouchable<EnvironmentFiles>('files', touched)
import { gitOperations } from '@src/shared/plugins/git/operations'
import { gitShowOperations } from '@src/shared/plugins/git/show-operations'
import { gitWorktreeOperations } from '@src/shared/plugins/git/worktree-operations'
import { interactionOperations } from '@src/shared/plugins/interactions/operations'
import { app, content, type Id } from './operations.testutil'
import { INTERACTION_ROWS, type InteractionRun } from './interaction-rows'

import { toJsonSchema } from '@valibot/to-json-schema'
import { linesOf } from '@tests/files/data-folder-lines'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
it('die Operationen des Katalogs', () => {
  const wanted = interactionOperations.flatMap(({ id, input }) =>
    linesOf(id, toJsonSchema(input, { errorMode: 'ignore' }))
  )
  expect(gaps(wanted, INTERACTION_ROWS)).toEqual(complete)
  expect(AGENT_OPERATIONS).toEqual([
    ...KERNEL_OPERATIONS,
    ...gitOperations,
    ...gitWorktreeOperations,
    ...gitShowOperations,
    // Ohne ihre Dateien: Diese Prüfung muss auch ohne diese Erweiterungen übersetzen.
    ...AGENT_OPERATIONS.filter(({ id }) => id.startsWith('design-studio.')),
    ...AGENT_OPERATIONS.filter(({ id }) => id.startsWith('canvas.')),
    ...AGENT_OPERATIONS.filter(({ id }) => id.startsWith('checks.')),
    ...interactionOperations,
    ...AGENT_OPERATIONS.filter(({ id }) => id.startsWith('pull-requests.'))
  ])
})

it.each(Object.entries(INTERACTION_ROWS).filter(([, row]) => row.files === 'none'))('%s', LIMIT, async (line, row) => {
  const touched: string[] = []
  const [id = ''] = line.split('#')
  const run: InteractionRun = app({ environmentFiles: nowhere(touched) }).run()
  let input: object = 'input' in row ? (row.input as object) : {}
  if ('asked' in row) {
    const { interactionId } = await run.value('interactions.create', { requestKey: 'k0', content })
    input = row.asked(String(interactionId))
  }
  const answer = await run.answer(id as Id, input)
  // Eine Komponente, die es nicht gibt, ist auch eine Antwort des Handlers.
  if (line !== 'interactions.template#component') expect(answer).toMatchObject({ ok: true })
  else expect(answer).toEqual({ reason: 'unsupported', detail: { path: '/id' } })
  expect(touched).toEqual([])
})

it.each(only(INTERACTION_ROWS, 'rule', 'probe'))('%s', LIMIT, async (_id, row) => {
  expect(await probe(await (row as { probe(): ProbeEntry | Promise<ProbeEntry> }).probe())).toEqual([])
})
