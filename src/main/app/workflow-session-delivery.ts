import { terminal } from '../../shared/contract/terminal'
import { MAX_PROMPT } from '../../shared/contract/values'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { Page } from '../ports/page'
import { publish } from '../page/publish'
import type { Sessions, StartInput } from '../sessions'
import type { StartSessionResult, ResumeSessionResult } from '../../shared/session'
import type { Terminals } from '../terminal'
import type { PromptRequest } from '../workflows'
import { deliverPrompt, targetSession } from './workflow-prompt'

interface Parts {
  /** Nur eine aktuell belegte Stufe genügt. Gespeicherte CLI-Optionen sind kein Nachweis. */
  sessionLevel?: (id: SessionId) => Promise<'read-only' | 'edit' | 'full' | undefined>
  start: (request: PromptRequest, input: StartInput) => Promise<StartSessionResult>
  resume: (request: PromptRequest, id: SessionId) => Promise<ResumeSessionResult>
  list: Pick<Sessions, 'environmentSessions' | 'isInboxSession' | 'listedAfresh' | 'schedulePush'>
  terminals: Pick<Terminals, 'terminalOwner' | 'beginPrompt' | 'endPrompt' | 'isStopping' | 'terminalForInput'>
  scopeOf: (page: Page) => { alive: boolean }
  project: (page: Page) => AbsolutePath | undefined
}
const failed = { reason: 'fail' } as const
const uncertain = { reason: 'unknown' } as const

function instruction(request: PromptRequest) {
  const text = request.prompt.replaceAll('\r\n', '\n').trim()
  if (!text || text.length > MAX_PROMPT || /^[!/]/u.test(text)) return undefined
  // Escape, Terminalkürzel und einzelne Wagenrückläufe dürfen nicht aus einem Platzhalter stammen.
  for (const char of text) {
    const code = char.charCodeAt(0)
    if ((code < 32 && char !== '\n' && char !== '\t') || (code >= 127 && code <= 159)) return undefined
  }
  return request.skill ? 'Skill ' + request.skill + '\n' + text : text
}

type Current = () => boolean

/** Die Freigabe und das Fenster müssen beide noch gelten, auch nach der asynchronen Prüfung. */
async function allowed(request: PromptRequest, current: Current) {
  return current() && (await request.stillAllowed()) && current()
}

async function sendExisting(parts: Parts, request: PromptRequest, id: SessionId, text: string, alive: Current) {
  const { terminals, list } = parts
  const { page } = request
  if (await list.isInboxSession(id)) return failed
  if (!(await allowed(request, alive)) || !terminals.beginPrompt(id)) return failed
  try {
    const owner = terminals.terminalOwner(id)
    if (owner && owner.id !== page.id) return failed
    if (!owner) {
      const result = await parts.resume(request, id)
      if (result.outcome !== 'resumed') return result.outcome === 'elsewhere' ? failed : uncertain
    }
    if (!(await allowed(request, alive))) return uncertain
    publish(page, terminal.show, id)
    const delivered = await deliverPrompt(
      {
        current: () => alive() && !terminals.isStopping(id),
        stillAllowed: request.stillAllowed,
        connection: () => (terminals.terminalOwner(id)?.id === page.id ? terminals.terminalForInput(id) : undefined),
        listed: () => list.listedAfresh(id)
      },
      text
    )
    return delivered ? { sessionId: id } : uncertain
  } finally {
    terminals.endPrompt(id)
  }
}

async function existing(parts: Parts, request: PromptRequest, prompt: string, alive: Current) {
  // Die aktuelle Berechtigungsstufe einer fremden Session ist nicht belegt.
  // Ein gespeicherter Startmodus würde spätere Änderungen nicht ausschließen.
  if (!parts.sessionLevel) return failed
  const all = await parts.list.environmentSessions(request.environment, { fresh: true })
  if (!(await allowed(request, alive))) return failed
  const id = targetSession(all, request.target)
  if (!id) return failed
  if (request.cwd && all.find((s) => s.id === id)?.worktree !== request.cwd) return failed
  async function stillAllowed() {
    const level = await parts.sessionLevel?.(id!)
    if (level !== 'read-only' && (level !== 'edit' || request.readOnly)) return false
    return request.stillAllowed()
  }
  if (!(await stillAllowed())) return failed
  return sendExisting(parts, { ...request, stillAllowed }, id, prompt, alive)
}

/** Verwendet dieselbe Fensterbindung, Startreservierung und Fortsetzung wie die manuellen Sessions. */
export function createPromptPort(parts: Parts) {
  return {
    async send(request: PromptRequest) {
      const { page, environment, target, signal, model, effort } = request
      const scope = parts.scopeOf(page)
      const alive = () =>
        scope.alive &&
        !signal?.aborted &&
        !page.isDestroyed() &&
        !page.isLoading() &&
        parts.project(page) === environment
      const prompt = instruction(request)
      if (!prompt || !(await allowed(request, alive))) return failed
      const guarded = { ...request, stillAllowed: () => allowed(request, alive) }
      if (target !== 'new') return existing(parts, guarded, prompt, alive)
      const result = await parts.start(guarded, {
        folder: '',
        model,
        effort,
        prompt,
        permissionMode: request.readOnly ? 'plan' : 'manual'
      })
      if (!result.ok || !(await allowed(request, alive))) return uncertain
      parts.list.schedulePush()
      publish(page, terminal.show, result.sessionId)
      return { sessionId: result.sessionId }
    }
  }
}
