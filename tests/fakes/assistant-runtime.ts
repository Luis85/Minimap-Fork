/**
 * Ein Modell für den Assistenten der Workflows (workflow-board/83): Es antwortet mit `body` oder, mit `hang`, erst nie;
 * dann endet der Lauf nur mit dem Abbruch seines Aufrufers. `runs`: die Läufe, die es erreichten, mit Ordner und Prompt.
 */
import type { AgentTurns } from '@src/main/ports/agent-provider'
import type { AssistantRuntime } from '@src/main/workflows'
import { catalogueTexts } from '@src/shared/prompts/text-of'

export function fakeAssistant(body: object | 'hang') {
  const runs: { cwd: string; prompt: string; profile: string }[] = []
  let ended = 0
  const turns: AgentTurns = {
    async *startTurn(input, signal) {
      runs.push({ cwd: input.cwd, prompt: input.prompt, profile: input.capabilityProfile })
      try {
        yield { kind: 'started' }
        yield { kind: 'session-bound', sessionId: input.session.id }
        if (body === 'hang') {
          await new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve(), { once: true }))
          return
        }
        yield { kind: 'result', decision: { kind: 'reply', body: JSON.stringify(body) } }
      } finally {
        ended += 1
      }
    }
  }
  const runtime: AssistantRuntime = {
    provider: { turns },
    lease: async (_id, work) => work(),
    promptText: catalogueTexts('en')
  }
  return { runtime, turns, runs, ended: () => ended }
}

/** Eine Frage nach einem ersten Entwurf und die Antwort des Modells darauf; `skill` nennt einen Skill dazu. */
export const DRAFT_QUESTION = {
  mode: 'draft' as const,
  instructions: 'Erzeuge einen Ablauf',
  definition: { id: 'd', name: 'Test', nodes: [], lanes: [], flows: [] }
}
export const draftReply = (skill = 'review') => ({
  changes: [{ kind: 'task', type: 'prompt', name: 'Prüfen', skill }]
})
