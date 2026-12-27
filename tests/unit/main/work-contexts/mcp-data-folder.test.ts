/**
 * Die Werkzeuge des Servers „minimap-work-contexts“ und Minimaps Datenordner (agenten-zugriff/65): Jedes antwortet mit
 * einem Wert aus dem Bestand. Zu welchem Projekt die Umgebung gehört, sagt aber ihre Datei `.git`; liegt sie im
 * Datenordner, findet ein Agent das Projekt nicht. Der Regeltest der Einträge verweist hierher.
 */
import { afterEach, expect, it, vi } from 'vitest'
import { workContextTools } from '@src/main/adapters/work-context-mcp/tools'
import { MCP_TOOL_OPERATIONS } from '@src/shared/work-contexts/mcp-access'
import { SECRET_NAME, SECRET_TEXT } from '@tests/files/data-folder-world'
import { probe } from '@tests/files/data-folder-probe'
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

it.each(workContextTools.map(({ name }) => name))(
  '%s durch die gemeinsame Probe',
  { timeout: 60_000 },
  async (name) => {
    const leaks = await probe({
      // Der gemeinsame Git-Ordner des Projekts; ein Ordner ohne ihn wäre sein eigenes Projekt.
      stored: { '.git/HEAD': SECRET_TEXT },
      callers: ['external'],
      situations: ['inside', 'link'],
      async call({ environment, gitFiles }) {
        // Der Nutzer legt den Stand im Fenster an und gibt ihn frei; das geht in jeder Lage.
        const { id, bound } = await setup({ env: environment, files: gitFiles })
        const { mcp } = await bound('t1')
        const answer = await mcp.call(name, inputs(id)[name])
        return [answer, 'reply' in answer && 'value' in (answer.reply as object) ? SECRET_NAME : '']
      }
    })
    expect(leaks).toEqual([])
  }
)
