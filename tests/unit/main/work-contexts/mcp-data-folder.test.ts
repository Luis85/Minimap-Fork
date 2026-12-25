/**
 * Die Werkzeuge des Servers „minimap-work-contexts“ berühren keine Dateien der Umgebung (agenten-zugriff/65): Jedes
 * antwortet mit einem Wert aus dem Bestand und liest dafür keine Datei. Der Regeltest der Einträge verweist hierher.
 */
import { afterEach, expect, it, vi } from 'vitest'
import { workContextTools } from '@src/main/adapters/work-context-mcp/tools'
import { MCP_TOOL_OPERATIONS } from '@src/shared/work-contexts/mcp-access'
import { env, files, goal, setup } from './mcp-seed'

afterEach(() => void vi.restoreAllMocks())

const inputs = (id: string): Record<keyof typeof MCP_TOOL_OPERATIONS, object> => ({
  list_work_contexts: {},
  read_work_context: { id },
  load_work_context: { id, sections: ['goal'] },
  suggest_work_context_change: { id, base: 1, changes: [{ kind: 'edit', id: goal.id, text: 'besseres Ziel' }] },
  report_work_context_progress: { id, base: 1, tests: ['Lauf 1'] },
  work_context_history: { id }
})

it.each(workContextTools.map(({ name }) => name))('%s', async (name) => {
  const { id, bound } = await setup()
  const { mcp } = await bound('t1')
  const kind = vi.spyOn(files, 'kind')
  const own = (['realPath', 'directoryId'] as const).map((method) => vi.spyOn(files, method))
  const read = vi.spyOn(files, 'readText')
  const answer = await mcp.call(name, inputs(id)[name])
  expect(answer).toHaveProperty('reply.value')
  // Nur um das Projekt zu finden, löst der Bestand den Ordner der Session auf und fragt, wo darüber `.git` liegt.
  for (const [path] of own.flatMap((spy) => spy.mock.calls)) expect(path).toBe(env)
  for (const [path] of kind.mock.calls) expect(path).toMatch(/[\\/]\.git$/)
  expect(read).not.toHaveBeenCalled()
})
