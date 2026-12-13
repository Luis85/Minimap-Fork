import type { Page } from '../../ports/page'
import { startNewSession, type LaunchHandoff } from '../../sessions'
import { targets } from '../../../shared/provider-settings'
import { terminalPrompt } from '../../../shared/sessions/native-handoff'
import { sessionIdFrom } from '../../../shared/brands'
import type { NewSessionDependencies } from '../../sessions'
import type { ShellDependencies } from './shell'
import { startDirect } from './start-direct'
export type LaunchTransfer = (page: Page) => LaunchHandoff

// Neue CLI mit eigenen Anmeldedaten. Es wird niemals Text in eine fremde laufende PTY geschrieben.
export function chatTerminal(parts: NewSessionDependencies, shell: ShellDependencies): LaunchTransfer {
  return (page) => async (root, cwd, input, permitted) => {
    if (!permitted()) return { reason: 'permission-required' }
    const prompt = terminalPrompt(input.text, input.files)
    const id = String(input.providerId)
    if (id === targets.direct.instanceId) {
      const result = await startDirect(
        shell,
        page,
        { instanceId: targets.direct.instanceId, prompt },
        { cwd, permitted }
      )
      if ('reason' in result)
        return { reason: result.reason === 'permission-required' ? 'permission-required' : 'unavailable' }
      const key = sessionIdFrom(result.value.shellId)
      return key ? { value: key } : { reason: 'unclear' }
    }
    if (id !== targets.background.instanceId) return { reason: 'unsupported' }
    const terminalAllowed = (environment: string, folder?: string) =>
      environment === root && folder === cwd && permitted() && !!parts.terminalAllowed?.(root, cwd)
    const result = await startNewSession(
      { ...parts, terminalAllowed, literalPrompt: true },
      root,
      { folder: '', name: input.name, permissionMode: 'manual', prompt },
      page,
      undefined,
      undefined,
      cwd === root ? undefined : { kind: 'existing', path: cwd }
    )
    return result.ok ? { value: result.sessionId } : { reason: 'unclear' }
  }
}
