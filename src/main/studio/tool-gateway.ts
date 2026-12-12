/**
 * Das Gateway des Studio-Werkzeugs (design-studio/24, S10, Spike 06 §3): Token
 * je Start mit Grant (Umgebung, Arbeitsordner, Session, Einlösefrist), einmal
 * eingelöst über eine Verbindung der Pipe; danach ist diese Verbindung die
 * Autorität. Widerruf (`revoked`, `superseded`) beendet sie. Jede Abweisung hat
 * einen Grund aus `STUDIO_REFUSALS`. Die Zeit und das Token kommen von außen.
 *
 * Eine `sessionId` in der Eingabe wird nur abgeglichen. Die `ppid`, die der
 * MCP-Prozess meldet, prüft das Gateway einmal gegen die PID der Session
 * (Plausibilität, denn die Angabe stammt vom Prozess selbst).
 */
import * as v from 'valibot'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { containsPath, type PathPlatform } from '../../shared/path-containment'
import {
  fileInside,
  pipeRequestSchema,
  REDEEM_WINDOW_MS,
  REPORT_RESULT,
  reportResultSchema,
  type PipeReply,
  type ReportResultInput
} from '../../shared/studio/studio-tool'
import type { StudioRefusal } from '../../shared/studio/studio-refusal'
import type { StudioPipePeer } from '../ports/studio-tool'

/** Ein Start: wem das Token gehört und wie weit es ist. */
export interface ToolGrant {
  id: string
  /** Der feste Schlüssel der Konfigurationsdatei dieser Session. */
  key: string
  /** Der Ordner des Fensters: Journal und Rückmeldungen. */
  environment: AbsolutePath
  /** Der Arbeitsordner der Session (Umgebung oder Worktree): `cwd` und Dateien. */
  root: AbsolutePath
  /** Bei `claude --bg` erst nach dem Start bekannt. */
  session?: SessionId | undefined
  expiresAt: number
  state: 'issued' | 'bound' | 'revoked' | 'superseded'
  /** Was der MCP-Prozess beim Einlösen meldete. */
  ppid?: number | undefined
  /** Ergebnis der einmaligen Prüfung der `ppid`. */
  plausible?: boolean | undefined
}

type Answer = { ok: true; result?: unknown } | { reason: StudioRefusal }

export interface ToolGatewayParts {
  now(): number
  /** Ein neues Token: 32 zufällige Bytes. */
  token(): string
  platform: PathPlatform
  /** Die PID der Session laut `claude agents`; `undefined`, wenn sie nicht zu lesen ist. */
  pidOf(session: SessionId): Promise<number | undefined>
  /** `report_result` nach allen Prüfungen der Identität. */
  report(grant: ToolGrant & { session: SessionId }, input: ReportResultInput): Promise<Answer>
  /** Ein Grant wurde eingelöst (etwa: Token aus der Datei nehmen). */
  redeemed?: ((grant: ToolGrant) => void) | undefined
  /** Für den Verlauf: eine Abweisung, mit Grant, wenn einer bekannt ist, und dem genannten Auftrag. */
  refused?: ((reason: StudioRefusal, grant: ToolGrant | undefined, task: unknown) => void) | undefined
}

export function createToolGateway(parts: ToolGatewayParts) {
  const byToken = new Map<string, ToolGrant>()
  const byId = new Map<string, ToolGrant>()
  /** Offene Verbindungen je eingelöstem Grant. */
  const open = new Map<string, number>()
  let counter = 0

  function check(grant: ToolGrant): StudioRefusal | undefined {
    if (grant.state === 'revoked' || grant.state === 'superseded') return grant.state
    if (grant.state === 'issued' && parts.now() > grant.expiresAt) return 'expired'
    return undefined
  }

  function redeem(
    message: { token: string; ppid: number; cwd: string },
    bound: ToolGrant | undefined
  ): { grant?: ToolGrant; answer: Answer } {
    if (bound) return { answer: { reason: 'already-bound' } }
    if (!message.token) return { answer: { reason: 'no-token' } }
    const grant = byToken.get(message.token)
    if (!grant) return { answer: { reason: 'unknown-token' } }
    const refused = grant.state === 'bound' ? 'replay' : check(grant)
    if (refused) return { grant, answer: { reason: refused } }
    if (!containsPath(grant.root, message.cwd, parts.platform))
      return { grant, answer: { reason: 'wrong-environment' } }
    grant.state = 'bound'
    grant.ppid = message.ppid
    parts.redeemed?.(grant)
    return { grant, answer: { ok: true, result: { bound: true } } }
  }

  /** Die `ppid` gegen die PID der Session, einmal je Grant; ohne lesbare PID gilt sie. */
  async function plausible(grant: ToolGrant, session: SessionId): Promise<boolean> {
    if (grant.plausible === undefined) {
      const pid = await parts.pidOf(session).catch(() => undefined)
      grant.plausible = pid === undefined || grant.ppid === undefined || pid === grant.ppid
    }
    return grant.plausible
  }

  async function call(tool: string, input: unknown, grant: ToolGrant | undefined): Promise<Answer> {
    if (!grant) return { reason: 'not-bound' }
    const revoked = check(grant)
    if (revoked) return { reason: revoked }
    if (tool !== REPORT_RESULT) return { reason: 'unknown-tool' }
    const read = v.safeParse(reportResultSchema, input)
    if (!read.success) return { reason: 'invalid' }
    const { sessionId, files = [] } = read.output
    const { session } = grant
    if (!session || (sessionId !== undefined && sessionId !== session)) return { reason: 'foreign-session' }
    if (!(await plausible(grant, session))) return { reason: 'foreign-session' }
    if (!files.every((file) => fileInside(grant.root, file, parts.platform))) return { reason: 'outside-environment' }
    return parts.report({ ...grant, session }, read.output)
  }

  /** Eine Verbindung an der Pipe: erst einlösen, dann aufrufen. */
  function connect(): StudioPipePeer {
    let bound: ToolGrant | undefined
    return {
      async receive(message) {
        const read = v.safeParse(pipeRequestSchema, message)
        const id = read.success ? read.output.id : null
        let answer: Answer
        let grant = bound
        if (!read.success) answer = { reason: 'invalid' }
        else if (read.output.op === 'redeem') {
          const redeemed = redeem(read.output, bound)
          answer = redeemed.answer
          grant ??= redeemed.grant
          if ('ok' in answer && redeemed.grant) {
            bound = redeemed.grant
            open.set(bound.id, (open.get(bound.id) ?? 0) + 1)
          }
        } else answer = await call(read.output.tool, read.output.input, bound)
        if ('reason' in answer) {
          const task = read.success && read.output.op === 'call' ? read.output.input : undefined
          parts.refused?.(answer.reason, grant, task)
        }
        return { id, ...answer } satisfies PipeReply
      },
      closed() {
        if (bound) open.set(bound.id, (open.get(bound.id) ?? 1) - 1)
        bound = undefined
      }
    }
  }

  return {
    /** Ein neuer Start: ein Token, das bis zur Einlösefrist einmal gilt. */
    issue(grant: Pick<ToolGrant, 'key' | 'environment' | 'root' | 'session'>): { token: string; grant: ToolGrant } {
      const token = parts.token()
      counter += 1
      const issued: ToolGrant = {
        ...grant,
        id: `g${counter}`,
        expiresAt: parts.now() + REDEEM_WINDOW_MS,
        state: 'issued'
      }
      byToken.set(token, issued)
      byId.set(issued.id, issued)
      return { token, grant: issued }
    },
    /** Trägt die Session nach, sobald `claude agents` sie nennt. */
    bind(id: string, session: SessionId): void {
      const grant = byId.get(id)
      if (grant) grant.session = session
    },
    /** Beendet die Identität: `revoked` (Nutzer, gescheiterter Start), `superseded` (neuer Start, neues Token). */
    revoke(id: string, why: 'revoked' | 'superseded'): void {
      const grant = byId.get(id)
      if (grant && grant.state !== 'revoked' && grant.state !== 'superseded') grant.state = why
    },
    /**
     * Ob der Grant jetzt trägt: ausgegeben und in der Frist, oder eingelöst mit
     * offener Verbindung. Sonst hilft nur ein neues Token (Wecken) oder die Datei.
     */
    live(id: string): boolean {
      const grant = byId.get(id)
      if (!grant || check(grant)) return false
      return grant.state === 'issued' || (open.get(id) ?? 0) > 0
    },
    connect
  }
}

export type ToolGateway = ReturnType<typeof createToolGateway>
