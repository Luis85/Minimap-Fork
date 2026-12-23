import * as v from 'valibot'
import { turnInputSchema, type TurnInput } from '../../../shared/agent-provider'
import { claudeTurnCall } from '../../../shared/cli-calls/claude-runs'
import { composeCall } from '../../../shared/cli-calls/compose'
import { inboxServerValues } from '../../../shared/cli-calls/minimap'
import type { AgentTurns } from '../../ports/agent-provider'
import type { CliCalls } from '../../ports/agent-cli'
import { ClaudeTurnOutput } from './turn-output'
import { composeTurnPrompt, defaultPromptText, turnRefusal, type PromptText } from '../../../shared/prompts/compose'
import { claudePrintAuth } from './auth'
import type { ClaudeTurnSettings } from './turn-settings'

type Calls = Pick<CliCalls, 'start'> & Partial<Pick<CliCalls, 'admit'>>
/**
 * Die geprüfte Eingabe und der Text für stdin aus dem Prompt-Modul (cli-aufrufe/17); sonst der Grund: `too-large` über
 * der Grenze des Turns (P6), jeder andere als `invalid-input`.
 */
function checkedTurn(candidate: TurnInput, promptText: PromptText) {
  const read = v.safeParse(turnInputSchema, candidate)
  if (!read.success || !v.is(v.pipe(v.string(), v.uuid()), candidate.session?.id)) return 'invalid-input' as const
  const composed = composeTurnPrompt(read.output.prompt, promptText('turn.decision'), 'stdin-text')
  return 'reason' in composed ? turnRefusal(composed) : { input: read.output, composed }
}

/**
 * Der Server der verwalteten Inbox-Werkzeuge: das Programm mit dem Aufruf aus dem Weg `minimap.inbox` des Katalogs
 * (cli-aufrufe/06); ohne Programm oder mit einem Ordner, der sich nicht zusammensetzen lässt, keiner.
 */
function inboxServer(command: string | undefined, cwd: string) {
  if (!command) return undefined
  const call = composeCall('minimap.inbox', {}, { values: inboxServerValues(cwd) })
  return 'reason' in call ? undefined : { command, args: call.args }
}

export function claudeTurns(
  calls: Calls,
  policy: ClaudeTurnSettings,
  promptText: PromptText = defaultPromptText
): AgentTurns {
  return {
    async *startTurn(candidate, signal) {
      const checked = checkedTurn(candidate, promptText)
      if (typeof checked === 'string') {
        yield { kind: 'failure', reason: checked }
        return
      }
      const { input, composed } = checked
      const { cwd, deadline } = input
      const inbox = input.managedMcp
        ? inboxServer(await policy.managedMcpCommand?.().catch(() => undefined), cwd)
        : undefined
      if (
        input.managedMcp &&
        (!inbox ||
          input.session.kind !== 'new' ||
          [cwd, inbox.command].some((path) => path.includes('${') || path.includes('\0')))
      ) {
        yield { kind: 'failure', reason: 'invalid-input' }
        return
      }
      if (!(await policy.available().catch(() => false))) {
        yield { kind: 'failure', reason: 'permission-required' }
        return
      }
      const auth = await claudePrintAuth(calls, { cwd, deadline, signal }).catch(() => 'failed' as const)
      if (auth !== 'signed-in') {
        yield { kind: 'failure', reason: auth === 'unsupported' ? 'not-installed' : auth }
        return
      }
      const permissions = input.capabilityProfile === 'full' ? await policy.permissions().catch(() => undefined) : {}
      if (!permissions) {
        yield { kind: 'failure', reason: 'permission-required' }
        return
      }
      // Autopilot, Inbox und Antwort nur lesend: ein Weg, verschieden nur in den Werten je Aufruf (Q6).
      const { values, profile, env } = claudeTurnCall(input, permissions, composed.schema, inbox)
      const request = { values, profile, input: { kind: composed.kind, value: composed.value }, ...(env && { env }) }
      yield* new ClaudeTurnOutput(input).streamCliTurn(calls, request, signal)
    }
  }
}
