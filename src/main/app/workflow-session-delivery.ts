import * as v from 'valibot'
import { terminal } from '../../shared/contract/terminal'
import { UNATTENDED_DENIED } from '../../shared/cli-calls/claude-runs'
import { ptyText } from '../../shared/prompts/encode/terminal'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { CLI_CALL_STOPS } from '../../shared/cli-calls/types'
import type { FailureKind } from '../../shared/failure'
import type { WindowConnection } from '../ports/connection'
import { publish } from '../page/publish'
import { lendWriter, type StartInput } from '../sessions'
import type { StartSessionResult, ResumeSessionResult } from '../../shared/session'
import type { PromptRequest } from '../workflows'
import type { NativeFolders } from '../ports/native-folders'
import { providerTarget, type ProviderTarget } from '../../shared/sessions/provider-target'
import type { NativePrompts } from './workflow-native-delivery'
import { deliverPrompt } from './workflow-prompt'
import { confirmSession, resolveSession, stillSelected, type ConsentParts } from './workflow-session-consent'

interface Parts extends ConsentParts {
  claimWriter?: NativeFolders['claimWriter']
  /** Ohne `use`: Eine bestehende Session im Terminal prüft ihr Fortsetzen selbst mit ihrem Anbieter. */
  permitted: (root: string, cwd: string, use?: PromptUse) => boolean
  /** Ob der Anbieter Modell und Aufwand des Auftrags kennt. */
  accepts: (request: PromptRequest, target: ProviderTarget) => Promise<boolean>
  /** Ob die Konfiguration im Startordner den Modus `auto` ausblendet; im Zweifel ja. */
  autoHidden: (folder: string) => Promise<boolean>
  native?: NativePrompts | undefined
  start: (request: PromptRequest, input: StartInput) => Promise<StartSessionResult>
  resume: (request: PromptRequest, id: SessionId) => Promise<ResumeSessionResult>
  scopeOf: (page: WindowConnection) => { alive: boolean }
  project: (page: WindowConnection) => AbsolutePath | undefined
}
export type PromptUse = Pick<PromptRequest, 'model' | 'readOnly'> & { target: ProviderTarget }
const failed = { reason: 'fail' } as const
const uncertain = { reason: 'unknown' } as const
/** Danach läuft sicher keine Session, etwa bei abgelehntem Aufruf: Der Schritt ist gescheitert, nicht ungeklärt. */
const neverStarted: readonly FailureKind[] = [
  'bypass-disclaimer',
  'not-started',
  'invalid-input',
  // Jede Stelle des Starts meldet es vor dem Aufruf der CLI: keine Freigabe mehr, oder der Worktree fehlt.
  'gone',
  ...CLI_CALL_STOPS
]

/**
 * Der Text für die PTY über den Kodierer `terminal` (cli-aufrufe/20): ohne Rand, `!` und `/` am Anfang (Befehle der
 * CLI) und leerer Text abgelehnt, davor `Skill <name>`. Escape, Terminalkürzel und einzelne Wagenrückläufe aus einem
 * Platzhalter entfernt der Schutzsatz, wie bei jedem Nutzertext (P5).
 */
function instruction(request: PromptRequest) {
  const text = ptyText(request.prompt, { skill: request.skill })
  return 'text' in text ? text.text : undefined
}

type Current = () => boolean

/** Die Freigabe und das Fenster müssen beide noch gelten, auch nach der asynchronen Prüfung. */
async function allowed(request: PromptRequest, current: Current) {
  return current() && (await request.stillAllowed()) && current()
}

type Resolved = NonNullable<Awaited<ReturnType<typeof resolveSession>>>

async function sendExisting(parts: Parts, request: PromptRequest, session: Resolved, text: string, current: Current) {
  const { id } = session
  const { page } = request
  const { terminals } = parts
  const original = session.location === 'app' ? terminals.terminalForInput(id) : undefined
  if (session.location === 'app' && !original) return failed
  if (!(await confirmSession(parts, request, session, text))) return failed
  const approved = async () => (await stillSelected(parts, request, session)) && (await allowed(request, current))
  if (!current() || !(await approved())) return failed
  if (!original) {
    const result = await parts.resume({ ...request, stillAllowed: approved }, id)
    if (result.outcome !== 'resumed') return result.outcome === 'elsewhere' ? failed : uncertain
  }
  if (!(await allowed(request, current))) return uncertain
  publish(page, terminal.show, id)
  const delivered = await deliverPrompt(
    {
      current,
      stillAllowed: request.stillAllowed,
      verifyTarget: () => stillSelected(parts, request, session, true),
      connection: () =>
        terminals.terminalOwner(id)?.id === page.id ? (original ?? terminals.terminalForInput(id)) : undefined,
      listed: () => parts.list.listedAfresh(id)
    },
    text
  )
  return delivered ? { sessionId: id } : uncertain
}

async function existing(parts: Parts, request: PromptRequest, prompt: string, alive: Current) {
  if (request.reuse?.level !== 'full' || request.readOnly) return failed
  const session = await resolveSession(parts, request)
  if (!session) return failed
  const { id } = session
  const current = () => alive() && !parts.terminals.isStopping(id)
  if (!(await allowed(request, current)) || !parts.terminals.beginPrompt(id)) return failed
  try {
    const hold = await parts.claimWriter?.(request.environment, request.cwd ?? request.environment, {
      kind: 'workflow',
      label: request.reuse.runId,
      reuse: id
    })
    if (hold && 'reason' in hold) return hold.reason === 'busy' ? { reason: 'checkout-busy' as const } : failed
    const owner = hold && lendWriter(hold.value)
    try {
      return await sendExisting(parts, { ...request, takeWriter: owner?.take }, session, prompt, current)
    } finally {
      owner?.dispose()
    }
  } finally {
    parts.terminals.endPrompt(id)
  }
}

/**
 * Von Hand gestartet fragt eine Session vor dem Schreiben. Unbeaufsichtigt nimmt sie den Start ohne Klick des
 * Autopiloten, höchstens mit der freigegebenen Stufe `workspace`, und darf nicht mergen (workflows/74).
 */
async function rightsOf(parts: Parts, request: PromptRequest): Promise<Pick<StartInput, 'profile' | 'unattended'>> {
  if (!request.unattended) return { profile: request.readOnly ? 'read-only' : 'approval' }
  const autoHidden = await parts.autoHidden(request.cwd ?? request.environment)
  return {
    profile: request.readOnly ? 'read-only' : 'workspace',
    unattended: { autoHidden, denied: UNATTENDED_DENIED }
  }
}

/**
 * Was der Nutzer selbst beheben kann, nennt der Lauf als Grund, statt nur zu scheitern (workflows/74): ein eigenes
 * Argument oder den Ordner, dem Claude Code noch nicht vertraut.
 */
function notStarted(kind: FailureKind) {
  if (kind === 'flag-locked' || kind === 'workspace-trust') return { reason: kind }
  return neverStarted.includes(kind) ? failed : uncertain
}

/** Eine neue Session im Terminal, über den Start der manuellen Sessions. */
async function startTerminal(
  parts: Parts,
  request: PromptRequest,
  target: ProviderTarget,
  prompt: string,
  alive: Current
) {
  if (!(await parts.accepts(request, target))) return failed
  const { model, effort, page } = request
  const result = await parts.start(request, {
    folder: '',
    providerId: target.instanceId,
    model,
    effort,
    prompt,
    ...(await rightsOf(parts, request))
  })
  if (!result.ok) return notStarted(result.failure.kind)
  if (!(await allowed(request, alive))) return uncertain
  parts.list.schedulePush()
  // Bei einem Autopiloten klickte niemand: Was der Nutzer gerade ansieht, bleibt vorn.
  if (!request.unattended) publish(page, terminal.show, result.sessionId)
  return { sessionId: result.sessionId }
}

type NativeSession = NonNullable<ReturnType<NativePrompts['find']>>

async function sendNative(
  { native, ...parts }: Parts,
  request: PromptRequest,
  target: ProviderTarget,
  session: NativeSession | undefined,
  prompt: string,
  alive: Current
) {
  if (!native) return failed
  const result = session
    ? await native.reuse(session, request, prompt, alive, (shown) => confirmSession(parts, request, shown, prompt))
    : await native.start(request, target, prompt, alive)
  if ('sessionId' in result) publish(request.page, terminal.show, result.sessionId)
  return result
}

/** Der Anbieter des Auftrags: bei einer bestehenden nativen Session ihrer, bei einer neuen der gewählte. */
function targetOf(request: PromptRequest, session: NativeSession | undefined): ProviderTarget | undefined {
  if (!session) return request.target === 'new' ? request.provider : undefined
  const parsed = v.safeParse(providerTarget, { instanceId: session.snapshot.providerId, kind: 'native' })
  return parsed.success ? parsed.output : undefined
}

/** Verwendet dieselbe Fensterbindung, Startreservierung und Fortsetzung wie die manuellen Sessions. */
export function createPromptPort(parts: Parts) {
  return {
    async send(request: PromptRequest) {
      const { page, environment, signal } = request
      const session = request.target === 'new' ? undefined : parts.native?.find(request)
      const target = targetOf(request, session)
      if (!target && (session || request.target === 'new')) return failed
      const model = session ? session.snapshot.lastRun?.config.model : request.model
      const scope = parts.scopeOf(page)
      const alive = () =>
        scope.alive &&
        !signal?.aborted &&
        !page.isClosed() &&
        !page.isLoading() &&
        parts.project(page) === environment &&
        parts.permitted(
          environment,
          request.cwd ?? environment,
          target && { target, model, readOnly: request.readOnly }
        )
      const prompt = instruction(request)
      if (!prompt || !(await allowed(request, alive))) return failed
      const guarded = { ...request, stillAllowed: () => allowed(request, alive) }
      if (!target) return existing(parts, guarded, prompt, alive)
      // Ein Chat hat keinen Start ohne Klick und keine Verweigerung.
      if (request.unattended && target.kind === 'native') return failed
      if (target.kind === 'native') return sendNative(parts, guarded, target, session, prompt, alive)
      return startTerminal(parts, guarded, target, prompt, alive)
    }
  }
}
