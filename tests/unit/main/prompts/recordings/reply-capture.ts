/**
 * Fängt für die Aufzeichnungen den Prompt ab, den ein Weg über `readOnlyReply` (`main/providers/read-only-reply.ts`)
 * an den Anbieter gibt: ein Anbieter, der den Text des Turns festhält und mit `body` antwortet. Dieselbe Grenze wie in
 * `tests/unit/main/studio/ideation.test.ts`.
 */
import type { TurnEvent, TurnInput } from '@src/shared/agent-provider'

export function replyCapture(body = '{}') {
  const prompts: string[] = []
  const ports = {
    lease: async <T>(_: string, run: () => Promise<T>) => run(),
    provider: {
      id: 'test',
      authStatus: async (): Promise<'signed-in' | 'signed-out'> => 'signed-in',
      turns: {
        async *startTurn(input: TurnInput): AsyncGenerator<TurnEvent> {
          prompts.push(input.prompt)
          yield { kind: 'started' }
          yield { kind: 'session-bound', sessionId: input.session.id }
          yield { kind: 'result', decision: { kind: 'reply', body } }
        }
      }
    }
  }
  return { ports, prompts }
}
