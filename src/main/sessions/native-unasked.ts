/** Was Minimap ohne Rückfrage selbst erlaubt: Dateien im Worktree einer Idee und Befehle, die nur lesen (remote-control/66). */
import { onlyReads } from '../../shared/sessions/reading-command'
import type { NativeSnapshot } from '../../shared/sessions/native-session'
import { ideaWrites } from './native-idea'

type Request = Extract<NativeSnapshot, { phase: 'active' }>['pending'][number]

const reads = ({ kind, subject }: Request): boolean => kind === 'command' && onlyReads(subject)

export function unaskedActions(...parts: Parameters<typeof ideaWrites>) {
  const writes = ideaWrites(...parts)
  return {
    concerns: (request: Request): boolean => reads(request) || writes.concerns(request),
    allowed: async (request: Request): Promise<boolean> => reads(request) || writes.allowed(request)
  }
}
