import { setTimeout as pause } from 'node:timers/promises'
import { isCallRefusal, type ProjectStop } from '../../../../shared/cli-calls/types'
import type { AttachId } from '../../../../shared/claude/claude-cli'
import type { AutopilotQuestionSessions } from '../../../agent-inbox'
import type { BackgroundTurnControl } from '../../../ports/agent-provider'
import type { AutopilotQuestionRun } from '../../../ports/autopilot-questions'
import type { Sessions } from '../../../sessions'

const unclear = { reason: 'unclear' } as const
const notSent = { reason: 'not-sent' } as const
type ResumeParts = {
  automation: ((root: string, cwd: string) => boolean) | undefined
  /** Warum das Konto der Session in diesem Projekt nicht gilt (mehrere-konten/19). */
  accountStop(root: string, run: Pick<AutopilotQuestionRun, 'sessionId' | 'cwd'>): ProjectStop | undefined
  sessions(): Pick<Sessions, 'sessionIdOfAttachId'>
  background: BackgroundTurnControl
  inspect: AutopilotQuestionSessions['inspect']
}
type BackgroundState = Awaited<ReturnType<AutopilotQuestionSessions['inspect']>>

async function stillStopped(
  read: () => Promise<BackgroundState>,
  attachId: AttachId | undefined,
  live: () => boolean
): Promise<boolean> {
  if (!live()) return false
  const fresh = await read()
  return live() && matchesStoppedJob(fresh, attachId)
}

function matchesStoppedJob(state: BackgroundState, attachId: AttachId | undefined): boolean {
  return state.state === 'stopped' && state.attachId === attachId
}

async function observeResumedJob(
  sessions: ResumeParts['sessions'],
  background: BackgroundTurnControl,
  run: AutopilotQuestionRun,
  attachId: AttachId
): Promise<boolean | undefined> {
  const actual = await sessions().sessionIdOfAttachId(attachId)
  if (actual === run.sessionId) return true
  if (!actual || attachId === run.stoppedId) return undefined
  await background.stop(attachId, run.cwd)
  return false
}

async function confirmResume(
  sessions: ResumeParts['sessions'],
  background: BackgroundTurnControl,
  run: AutopilotQuestionRun,
  { attachId, copy }: { attachId: AttachId; copy: boolean }
): Promise<boolean> {
  if (copy) {
    await background.stop(attachId, run.cwd)
    return false
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const confirmed = await observeResumedJob(sessions, background, run, attachId)
    if (confirmed !== undefined) return confirmed
    await pause(150)
  }
  return false
}

/**
 * Der Auftrag bleibt nur freigegeben, solange die Regel auch nach der letzten Statusabfrage gilt. Erst wenn sie
 * zustimmt, startet ein Prozess: Ohne ihr Ja ging sicher nichts hinaus (`not-sent`).
 */
export function resumeQuestion({
  automation,
  accountStop,
  background,
  sessions,
  inspect
}: ResumeParts): AutopilotQuestionSessions['resume'] {
  return async (root, run, live) => {
    const allowed = () => (!automation || automation(root, run.cwd)) && !accountStop(root, run)
    const off = accountStop(root, run)
    if (off) return { reason: off }
    if (!allowed()) return notSent
    const { stoppedId, answer } = run
    if (!answer || !stoppedId) return unclear
    let released = false
    const guard = async () => {
      const read = () => inspect(root, run)
      released = await stillStopped(read, stoppedId, () => live() && allowed()).catch(() => false)
      return released
    }
    const result = await background.resume(run.sessionId, stoppedId, run.cwd, answer.body, guard)
    if ('reason' in result) {
      if (isCallRefusal(result.reason)) return { reason: result.reason }
      return released ? unclear : notSent
    }
    return (await confirmResume(sessions, background, run, result.value)) ? { value: true } : unclear
  }
}
