/**
 * Das Tor der Agenten-API (agenten-zugriff/14, ADR 0034, Spec Grundsatz 6): Jeder Aufruf, ob über MCP oder später
 * über die lokale Tür der CLI, geht hier durch, in dieser Reihenfolge:
 *
 * 1. Operation im Katalog finden (`unknown-operation`),
 * 2. Aufrufer erkannt (`no-caller`, für ein beendetes Token je Session `access-revoked`; erkannt wird er vor dem Tor,
 *    `CallerOf`, Ticket 15),
 *    dann der Bereich eines Tokens mit Lauf (agenten-zugriff/25): Operationen nur für eigene Läufe gelten aus seinem
 *    Arbeitsordner, die übrigen aus seiner Umgebung samt Worktrees; ein fremder Ordner ist `outside-scope`. Ein Token
 *    aus `claude --bg` wartet hier auf seine Session,
 *    dann, ob die Operation für ihn gedacht ist (`callers`), gleich mit welcher Stufe und ohne Anfrage: eine nur für
 *    eigene Läufe (`no-access`) oder eine nur für den Menschen am Fenster (`human-only`, agenten-zugriff/44),
 *    dann öffnet ein Kern ohne Fenster die Umgebung eines Client-Tokens (`environmentOpen`, agenten-zugriff/47); geht das
 *    nicht, antworten nur Operationen für das ganze Profil (sonst `environment-not-open`),
 *    dann, bei einer Operation einer Kern-Erweiterung, ob diese für seine Umgebung an ist (`extension-off`,
 *    agenten-zugriff/24); vor dem Handler noch einmal, denn der Schalter wirkt sofort,
 * 3. Eingabe nach dem Schema (`invalid-input`),
 * 4. bei einer Operation einer Kern-Erweiterung zuerst der Zugriff in der Umgebung des Aufrufers: Ihr `scope` startet
 *    die Erweiterung, und das soll niemand ohne Stufe auslösen,
 *    dann das Ziel der Operation (`scope` des Handlers: Umgebung des Fensters, „Seite mitsenden“, Eingabe des Nutzers),
 * 5. Zugriff über das Register (`access.check`, Ticket 07), das bei fehlender Stufe die Anfrage anlegt, außer bei
 *    `asksForAccess: false` (Ticket 39); fehlt das Ziel
 *    oder liegt es in einer anderen Umgebung, zuerst der Zugriff in der Umgebung des Aufrufers (`unreachable`), damit
 *    ein Aufrufer ohne Stufe nicht erfährt, ob es das Fenster gibt. Für ein Fenster (`owner`, agenten-zugriff/43) fragt
 *    das Tor das Register nie: Für ihn zählt nur, dass das Ziel in seiner Umgebung liegt (`denied`),
 * 6. erst dann der Handler (`run`), und sein Wert nach dem Ausgabeschema (`operation-failed`).
 *
 * Endet das Token während des Aufrufs, bricht dessen Signal ab, und die Antwort ist `access-revoked`; geht die
 * Kern-Erweiterung der Operation aus, ebenso mit `extension-off`.
 *
 * Einen Strom (agenten-zugriff/38) abonniert `subscribe`, nie `answer`: dieselben Schritte, danach öffnet der Handler
 * seine Quelle (`open`), und das Tor bewacht den Strom bis zu seinem Ende (`./operation-stream.ts`). Er endet, sobald
 * Token, Erteilung oder Erweiterung enden. „Seite mitsenden“ und die Eingabe des Nutzers prüft es nur beim Abonnieren.
 *
 * Tür, MCP-Server und Mini-Brain rufen `answer` und `subscribe`, deren Typ weder `owner` noch `plugin` annimmt. Ein
 * Fenster ruft dieselben Schritte über `forWindow`.
 *
 * **Weiterruf** (agenten-zugriff/48, E161, E210): Der Handler einer Kern-Erweiterung ruft mit `request.call` weiter, als
 * der Aufrufer seiner Anfrage; Arbeit ohne Anfrage und Nutzer-Plugins rufen über `forExtension` als `plugin`. Beides steigt
 * hinter Schritt 2 ein, denn den Ordner eines Tokens prüft das Tor nur am Eingang der äußeren Anfrage. Dafür zählt zuerst,
 * ob die Erweiterung die Operation unter `calls` nennt (sonst `no-access`). Ein Weiterruf erreicht keine Operation nur für
 * eigene Läufe, legt nie eine Anfrage an den Nutzer an und endet spätestens mit der Anfrage, deren Aufrufer er trägt.
 *
 * Ohne Umgebung (Fenster auf der Startseite, Arbeit für das ganze Profil; E217) antworten nur Operationen mit
 * `wholeProfile`, jede andere ist `environment-not-open`.
 *
 * Kein Handler prüft den Zugriff selbst, und keiner läuft ohne ihn. Das Tor wirft nie; ein Wurf des Handlers wird
 * `operation-failed`.
 */
import * as v from 'valibot'
import type { AccessVerdict } from '../../shared/agent-api/access'
import type { Caller, CallerInEnvironment, HeldCaller, Owner } from '../../shared/agent-api/caller'
import { hasHolder } from '../../shared/agent-api/caller'
import {
  AGENT_API_REASONS,
  findOperation,
  isCall,
  isStream,
  type AgentApiReason,
  type AgentCall,
  type AgentOperation,
  type AgentStream,
  type OperationCatalog,
  type OperationOf,
  type ReasonOf
} from '../../shared/agent-api/define-operation'
import type { AgentApiAnswer } from '../../shared/agent-api/mcp-face'
import { refusalFields, type RefusalDetail } from '../../shared/agent-api/refusal-detail'
import type { AbsolutePath } from '../../shared/brands'
import { untilAborted } from '../../shared/util/until-aborted'
import { inputBreach } from '../../shared/interactions/reasons'
import type { McpImage } from '../../shared/mcp/tool-content'
import type { McpToolAsker } from '../ports/mcp-endpoint'
import type { Disposable } from '../ports/disposable'
import type { AccessRegister } from './access-register'
import type { ContributedOperations } from './contributed-operations'
import { endedStream, openStream, STREAM_BUFFER_BYTES, type StreamElement, type StreamSource } from './operation-stream'
import type { TokenHold } from './token-hold'

/** Warum ein Aufruf keinen Aufrufer hat: kein gültiges Token, oder das Token je Session endete mit seiner Session. */
export type NoCaller = { reason: 'no-caller' | 'access-revoked' }

/** Ein an seinem Token erkannter Aufrufer mit dem Halt des Tokens (`./token-hold.ts`), wenn es eines je Session ist; nie `owner`. */
export type RecognizedCaller = HeldCaller & { readonly hold?: TokenHold }

/** Der Aufrufer zu einem Werkzeugaufruf am Endpunkt, oder `no-caller` (Naht zu Ticket 15) bzw. `access-revoked`. */
export type CallerOf = (asker: McpToolAsker) => RecognizedCaller | NoCaller

/** Worauf eine Operation zielt, so wie `accessFor` es braucht. */
interface AccessScope<Environment extends AbsolutePath | undefined = AbsolutePath> {
  environment: Environment
  /** „Seite mitsenden“ des Fensters (Q2); ohne Fenster `true`. */
  pageIncluded: boolean
  userActive?: boolean
}

/** Der Aufrufer, wie ein Handler ihn sieht: Ohne Umgebung kommt er nur zu einer Operation für das ganze Profil. */
type CallerFor<Op extends AgentOperation> = Op extends { wholeProfile: true } ? Caller : CallerInEnvironment

interface OperationRequest<Input extends v.GenericSchema = v.GenericSchema, By extends Caller = Caller> {
  caller: By
  input: v.InferOutput<Input>
  /** Bricht ab, wenn niemand mehr auf die Antwort wartet (agenten-zugriff/30); ein wartender Handler endet dann. */
  signal: AbortSignal
}

/** Womit ein Weiterruf früher enden kann als seine Anfrage. */
interface OnwardOptions {
  signal?: AbortSignal | undefined
}

/**
 * Ruft weitere Operationen des Katalogs, je nach Weg im Auftrag einer Anfrage oder als `plugin`. Was die Erweiterung nicht
 * unter `calls` nennt, ist `no-access`. Einen Grund des Tors reicht ein Handler unverändert weiter.
 */
export interface Onward<Options = OnwardOptions> {
  call(operation: string, input: unknown, options?: Options): Promise<AgentApiAnswer>
  /** Dasselbe für einen Strom; er endet mit `signal`. */
  subscribe(operation: string, input: unknown, options?: Options): Promise<AsyncIterable<StreamElement> | Refused>
}

/** Nur der Handler einer Kern-Erweiterung ruft weiter; einer des Kerns nimmt Ports und Dienste. */
type WithOnward = Partial<Onward>

/** Ein Grund, wahlweise mit der Einzelheit, was zu korrigieren ist (agenten-zugriff/30). */
type Refusal<Reason extends string> = { reason: Reason; detail?: RefusalDetail }

/** Das Ziel, wie es der Operation zusteht: ohne Umgebung nur für das ganze Profil. */
type ScopeFor<Op extends AgentOperation> = AccessScope<CallerFor<Op>['environment']>

/** Der Wert eines Handlers, vor der Prüfung nach dem Ausgabeschema. */
type HandlerValue<Op extends AgentCall> = {
  ok: true
  value: v.InferInput<Op['output']>
  /** Die kurze Textfassung neben dem Wert; ohne sie der Wert als JSON. */
  text?: string
  images?: readonly McpImage[]
}

/** Was ein Aufruf im Hauptprozess tut: sein Ziel bestimmen, dann, nur mit Zugriff, antworten. */
export interface OperationHandler<Op extends AgentCall = AgentCall> {
  scope(request: OperationRequest<Op['input'], CallerFor<Op>>): Promise<ScopeFor<Op> | Refusal<ReasonOf<Op>>>
  run(
    request: OperationRequest<Op['input'], CallerFor<Op>> & WithOnward & { scope: ScopeFor<Op> }
  ): Promise<HandlerValue<Op> | Refusal<ReasonOf<Op>>>
}

/** Was ein Strom im Hauptprozess tut: sein Ziel bestimmen, dann, nur mit Zugriff, seine Quelle öffnen. */
export interface StreamHandler<Op extends AgentStream = AgentStream> {
  scope(request: OperationRequest<Op['input'], CallerFor<Op>>): Promise<ScopeFor<Op> | Refusal<ReasonOf<Op>>>
  /** `signal` bricht ab, sobald der Strom endet; angemeldet und gelesen wird die Quelle erst danach. */
  open(
    request: OperationRequest<Op['input'], CallerFor<Op>> & WithOnward & { scope: ScopeFor<Op> }
  ): Promise<StreamSource<v.InferInput<Op['snapshot']>, v.InferInput<Op['change']>> | Refusal<ReasonOf<Op>>>
}

/** Der Handler einer Operation, gleich welcher Art; er nimmt den weitesten Fall, einen Aufrufer ohne Umgebung. */
export type AnyOperationHandler =
  | OperationHandler<AgentCall & { readonly wholeProfile: true }>
  | StreamHandler<AgentStream & { readonly wholeProfile: true }>

/** Je Operation des Katalogs der Handler ihrer Art; fehlt einer, scheitert das Übersetzen. */
export type OperationHandlers<C extends OperationCatalog> = {
  readonly [Id in Extract<C[number], AgentCall>['id']]: OperationHandler<Extract<OperationOf<C, Id>, AgentCall>>
} & {
  readonly [Id in Extract<C[number], AgentStream>['id']]: StreamHandler<Extract<OperationOf<C, Id>, AgentStream>>
}

/** Das Ziel einer Operation ohne Fenster: die Umgebung des Aufrufers. */
export const callerScope = async <By extends Caller>({
  caller
}: {
  caller: By
}): Promise<AccessScope<By['environment']>> => ({
  environment: caller.environment,
  pageIncluded: true
})

/** Öffnet die Umgebung des erkannten Aufrufers, wenn sie es noch nicht ist; `false`: Es geht nicht. */
export type OpensEnvironment = (caller: Caller) => Promise<boolean>

/** Eine Frage an das Register: `check`, das eine Anfrage anlegt, oder `peek`, ohne Wirkung. */
type AskAccess = (...question: Parameters<AccessRegister['check']>) => AccessVerdict | typeof failed

interface GateParts<C extends OperationCatalog> {
  operations: C
  handlers: OperationHandlers<C>
  /**
   * `peek` und `onChange` bewachen einen Strom, `peek` prüft auch eine Operation, die nie anfragt (`asksForAccess`);
   * ohne sie antwortet das Tor dort `operation-failed`.
   */
  access: Pick<AccessRegister, 'check'> & Partial<Pick<AccessRegister, 'peek' | 'onChange'>>
  /** Die Operationen der Kern-Erweiterungen (`./contributed-operations.ts`); ohne nur die des Kerns. */
  contributed?:
    | (Pick<ContributedOperations, 'operations' | 'handlerFor' | 'onChange' | 'instructionsFor'> &
        Partial<Pick<ContributedOperations, 'callsOf' | 'extensionOf'>>)
    | undefined
  /** Ist diese Umgebung gerade offen? Gefragt nur für eine Erweiterung, die eine nennt; ohne gilt keine als offen. */
  isOpen?: ((environment: AbsolutePath) => boolean) | undefined
  /** Nur im Kern aus `minimap serve`; ohne gilt jede Umgebung als offen. */
  environmentOpen?: OpensEnvironment | undefined
  /** So viel hält ein Strom ungelesen; im Test klein. */
  streamBufferBytes?: number
}

/** Ein Aufruf am Tor: Kennung, erkannter Aufrufer (oder der Grund) und die rohe Eingabe. */
interface GateCall<By = RecognizedCaller | NoCaller> {
  operation: string
  caller: By
  input: unknown
  /** Der Ordner des Aufrufs (Arbeitsordner von CLI oder MCP-Prozess), roh; nur ein Token mit Lauf fragt ihn. */
  folder?: string | undefined
  /** Vom Gesicht: Verbindung zur Tür geschlossen, oder Aufruf im MCP-Client abgebrochen. */
  signal?: AbortSignal | undefined
}

/** Die Gründe des Registers dafür, dass die Stufe fehlt. */
const MISSING_LEVEL: ReadonlySet<string> = new Set(['no-access', 'access-pending', 'access-expired', 'access-revoked'])

/** Eine Ablehnung, bevor das Tor ihren Grund prüft. */
type Refused = Refusal<string>

const isRefused = (answer: object): answer is Refused => 'reason' in answer

const failed = { reason: 'operation-failed' } as const
const revoked = { reason: 'access-revoked' } as const
const foreign = { reason: 'outside-scope' } as const
const off = { reason: 'extension-off' } as const
const notOpen = { reason: 'environment-not-open' } as const
const notYours = { reason: 'no-access' } as const
const humanOnly = { reason: 'human-only' } as const
/** Die Erweiterung nennt die Operation nicht unter `calls`. */
const notNamed = { reason: 'no-access', detail: { rule: 'allowed_value', docs: 'calls' } } as const

/** Wie ein Aufruf nach dem Eingang weitergeht. */
interface Passage {
  /** Bricht mit dem Token des Aufrufers ab. */
  ended?: AbortSignal | undefined
  /** Ein Weiterruf: Er fragt das Register nur ohne Wirkung. */
  onward?: boolean
}

/** Ein Weiterruf: als wer, mit welchen erlaubten Operationen, und bis wann er höchstens läuft. */
interface OnwardCall {
  operation: string
  input: unknown
  caller: Caller
  calls: readonly string[]
  signal: AbortSignal
}

/** Ein Aufruf, gleich ob an einem Token erkannt oder aus einem Fenster. */
type AnyCall = GateCall<RecognizedCaller | NoCaller | Owner>

/**
 * Warum die Operation nicht für diesen Aufrufer gedacht ist, gleich mit welcher Stufe; `undefined`, wenn sie es ist. Ein
 * nicht erkannter ist weder ein eigener Lauf noch der Mensch.
 */
function closedTo({ callers }: AgentOperation, caller: Caller | NoCaller): Refused | undefined {
  if (callers === undefined) return undefined
  const known = 'kind' in caller ? caller : undefined
  if (callers === 'human') return known?.kind === 'owner' ? undefined : humanOnly
  return known?.kind === 'minimap-agent' && known.run ? undefined : notYours
}

/** Die Einzelheit einer Ablehnung samt dem Abschnitt der Dokumentation, den die Operation dazu nennt. */
function explained(operation: AgentOperation, input: unknown, refused: Refused) {
  const { reason, detail } = refused
  const docs = operation.docsFor?.(input, { reason, ...(detail?.path !== undefined && { path: detail.path }) })
  return docs === undefined ? detail : { ...detail, docs }
}

/** Der Aufrufer mit seiner Session, sobald der Halt seines Tokens den Aufruf zulässt, sonst der Grund. */
async function admitted(
  { callers }: AgentOperation,
  given: RecognizedCaller | Owner,
  folder: string | undefined,
  signal: AbortSignal
): Promise<Caller | { reason: AgentApiReason }> {
  if (given.kind === 'owner') return given
  const { hold, ...caller } = given
  if (!hold || caller.kind !== 'minimap-agent') return caller
  if (!(await hold.inside(folder, callers === 'own-runs' ? 'run' : 'environment')))
    return hold.ended.aborted ? revoked : foreign
  const session = await hold.session(signal)
  if (hold.ended.aborted) return revoked
  return session ? { ...caller, ...session } : failed
}

/**
 * Warum der Zugriff auf dieses Ziel nicht gilt; `undefined`, wenn er gilt. `ask` ist `check` oder, ohne Wirkung, `peek`.
 * Für ein Fenster (`owner`) fragt niemand das Register, auch „Seite mitsenden“ und die Eingabe des Nutzers zählen nicht:
 * Es ist der Nutzer selbst (E86). Auch eine Erweiterung (`plugin`) hat dort keinen Halter; ihr Recht ist `calls`. Die Umgebungen vergleicht es genau, wie `windowFor`; das irrt nur zur sicheren Seite.
 */
function denied(
  ask: AskAccess,
  { access }: AgentOperation,
  caller: Caller,
  scope: AccessScope<AbsolutePath | undefined>
): AgentApiReason | undefined {
  const { environment } = scope
  if (!hasHolder(caller)) return caller.environment === environment ? undefined : foreign.reason
  if (environment === undefined) return foreign.reason
  // Aufrufer und Stufe zuletzt: Ein Feld gleichen Namens im Ziel eines Handlers senkte sonst die verlangte Stufe.
  const verdict = ask({ ...scope, environment, caller, required: access })
  return 'reason' in verdict ? verdict.reason : undefined
}

/** Bricht ab, wenn das Token des Aufrufers endet; ein Fenster und ein dauerhaftes Token haben kein solches Ende. */
const endOf = (caller: RecognizedCaller | Owner): AbortSignal | undefined =>
  caller.kind === 'owner' ? undefined : caller.hold?.ended

/** Was nach der Prüfung läuft. */
type Go<Op extends AgentOperation, Answer> = (
  operation: Op,
  request: OperationRequest,
  passage: Passage
) => Promise<Answer | Refused>

/** Der Aufruf einer Erweiterung ohne Anfrage nennt seine Umgebung; `null` steht für das ganze Profil (E217). */
interface ExtensionOptions extends OnwardOptions {
  environment: AbsolutePath | null
}

export function createAgentApiGate<C extends OperationCatalog>(parts: GateParts<C>) {
  // Je Kennung der Handler ihrer Operation (`OperationHandlers`); hier zählt nur die Kennung.
  const kernel = parts.handlers as Readonly<Record<string, AnyOperationHandler | undefined>>
  const { contributed } = parts
  const operations: OperationCatalog = [...parts.operations, ...(contributed?.operations ?? [])]
  /** Der Handler für diese Umgebung; ohne ist die Erweiterung der Operation aus. */
  const handlerFor = (id: string, environment?: AbsolutePath): AnyOperationHandler | undefined =>
    kernel[id] ?? contributed?.handlerFor(id, environment)

  const known = (operation: AgentOperation, reason: string): boolean =>
    Object.hasOwn(operation.reasons, reason) || (AGENT_API_REASONS as readonly string[]).includes(reason)

  /**
   * Fehlt das Ziel oder liegt es in einer anderen Umgebung, zählt zuerst der Zugriff in der Umgebung des Aufrufers
   * (wie für ein Ziel dort, mit Anfrage): Wer die Stufe nicht hat, bekommt denselben Grund wie für ein Fenster, das es
   * gibt, und erfährt nicht, ob es eins gibt. Erst mit der Stufe kommt `no-window` oder `outside-scope`, und erst
   * dann die Einzelheit dazu.
   */
  async function unreachable(
    operation: AgentOperation,
    caller: Caller,
    refused: Refused,
    ask: AskAccess
  ): Promise<Refused> {
    const reason = denied(ask, operation, caller, await callerScope({ caller }))
    return reason ? { reason } : refusalFields(refused)
  }

  /**
   * Womit eine Operation das Register fragt. Eine mit `asksForAccess: false` fragt es ohne Wirkung, damit keine Anfrage
   * an den Nutzer entsteht (E184), und fällt nie auf `check` zurück. Ein Weiterruf fragt immer so; fehlt ihm die Stufe,
   * ist der Grund `no-access`, auch wenn sie ablief oder endete (E210).
   */
  function askFor({ asksForAccess }: AgentOperation, onward: boolean): AskAccess {
    if (onward) return quietly
    if (asksForAccess === false) return parts.access.peek ?? (() => failed)
    return parts.access.check
  }

  const quietly: AskAccess = (question) => {
    const verdict = parts.access.peek?.(question) ?? failed
    return 'askable' in verdict && MISSING_LEVEL.has(verdict.reason) ? { ...verdict, reason: notYours.reason } : verdict
  }

  /** Der Handler einer Operation einer Kern-Erweiterung, abgebrochen mit `extension-off`, sobald diese ausgeht. */
  async function whileOn(
    id: string,
    { caller, signal }: OperationRequest,
    handle: (signal: AbortSignal) => ReturnType<OperationHandler['run']>
  ) {
    // Eine Operation des Kerns geht nie aus: Ihr Handler bekommt das Signal des Aufrufs selbst.
    if (kernel[id] || !contributed) return handle(signal)
    const gone = new AbortController()
    const watched = contributed.onChange(() => {
      if (!handlerFor(id, caller.environment)) gone.abort()
    })
    try {
      const answer = await handle(AbortSignal.any([signal, gone.signal]))
      return gone.signal.aborted ? off : answer
    } finally {
      watched.dispose()
    }
  }

  /** Der Handler und sein Ziel, sobald der Zugriff darauf gilt, sonst der Grund. */
  async function reached(
    operation: AgentOperation,
    request: OperationRequest,
    { onward = false }: Passage
  ): Promise<{ handler: AnyOperationHandler; scope: AccessScope<AbsolutePath | undefined> } | Refused> {
    const { caller, signal } = request
    const ask = askFor(operation, onward)
    if (!kernel[operation.id]) {
      const reason = denied(ask, operation, caller, await callerScope({ caller }))
      if (reason) return { reason }
    }
    const handler = handlerFor(operation.id, caller.environment)
    if (!handler) return off
    const scope = await handler.scope(request)
    if ('reason' in scope) return unreachable(operation, caller, scope, ask)
    const reason = denied(ask, operation, caller, scope)
    if (reason) return reason === foreign.reason ? unreachable(operation, caller, foreign, ask) : { reason }
    // Während das Ziel bestimmt wurde, ging der Aufrufer: Der Handler beginnt nicht mehr, niemand liest den Grund.
    if (signal.aborted) return failed
    const now = handlerFor(operation.id, caller.environment)
    return now ? { handler: now, scope } : off
  }

  /**
   * Der Weiterruf für den Handler einer Kern-Erweiterung, als der Aufrufer seiner Anfrage, höchstens bis `until`. Ein
   * Handler des Kerns bekommt keinen.
   */
  function onwardOf({ id }: AgentOperation, caller: Caller, until: AbortSignal): WithOnward {
    const extension = kernel[id] ? undefined : contributed?.extensionOf?.(id)
    if (extension === undefined) return {}
    const asCaller = (operation: string, input: unknown, options?: OnwardOptions): OnwardCall => ({
      ...{ operation, input, caller },
      calls: contributed?.callsOf?.(extension, caller.environment) ?? [],
      signal: options?.signal ? AbortSignal.any([until, options.signal]) : until
    })
    return {
      call: (...asked) => onward<AgentCall, AgentApiAnswer>(asCaller(...asked), isCall, run),
      subscribe: (...asked) => onward<AgentStream, AsyncIterable<StreamElement>>(asCaller(...asked), isStream, follow)
    }
  }

  async function run(operation: AgentCall, request: OperationRequest, passage: Passage): Promise<AgentApiAnswer> {
    const target = await reached(operation, request, passage)
    if ('reason' in target) return target
    const { handler, scope } = target
    if (!('run' in handler)) return failed
    const done = new AbortController()
    const answer = await whileOn(operation.id, request, async (until) => {
      const further = onwardOf(operation, request.caller, AbortSignal.any([until, done.signal]))
      return handler.run({ ...request, ...further, signal: until, scope })
    }).finally(() => done.abort())
    if ('reason' in answer) return answer
    const value = v.safeParse(operation.output, answer.value)
    return value.success ? { ...answer, value: value.output } : failed
  }

  /** Öffnet einen Strom und nennt ihm, woran er sein Ende merkt; `ended` bricht mit dem Token des Aufrufers ab. */
  async function follow(operation: AgentStream, request: OperationRequest, passage: Passage) {
    const { ended } = passage
    const { peek, onChange } = parts.access
    if (!peek || !onChange) return failed
    const target = await reached(operation, request, passage)
    if ('reason' in target) return target
    const { handler, scope } = target
    if (!('open' in handler)) return failed
    const { caller, signal } = request
    return openStream<Refused>({
      operation,
      signal,
      bufferBytes: parts.streamBufferBytes ?? STREAM_BUFFER_BYTES,
      open: (until) => handler.open({ ...request, ...onwardOf(operation, caller, until), signal: until, scope }),
      watches: [onChange, ...(contributed ? [contributed.onChange] : [])],
      verdict() {
        if (ended?.aborted) return revoked.reason
        if (!handlerFor(operation.id, caller.environment)) return off.reason
        if (caller.kind === 'plugin' && !contributed?.callsOf?.(caller.id, caller.environment)) return off.reason
        return denied(peek, operation, caller, scope)
      }
    })
  }

  /** Warum der Aufrufer die Operation gar nicht erreicht. Hier öffnet der Kern ohne Fenster dessen Umgebung. */
  async function barredFor(operation: AgentOperation, caller: Caller): Promise<Refused | undefined> {
    const closed = closedTo(operation, caller)
    if (closed) return closed
    if (caller.environment === undefined) return operation.wholeProfile ? undefined : notOpen
    const opened = (await parts.environmentOpen?.(caller)) ?? true
    return opened || operation.wholeProfile ? undefined : notOpen
  }

  /** Was nach Eingang und Aufrufer beiden Wegen gemeinsam ist: Eingabe prüfen, dann `go`; ein Wurf ist `operation-failed`. */
  async function passed<Op extends AgentOperation, Answer extends object>(
    operation: Op,
    { caller, input: given, signal }: Omit<OnwardCall, 'operation' | 'calls'>,
    passage: Passage,
    go: Go<Op, Answer>
  ): Promise<Answer | Refused> {
    const barred = await barredFor(operation, caller)
    if (barred) return barred
    if (!handlerFor(operation.id, caller.environment)) return off
    const input = v.safeParse(operation.input, given)
    if (!input.success) {
      const { path, rule } = inputBreach(input.issues)
      const refused = { reason: 'invalid-input', detail: { ...(path && { path }), ...(rule && { rule }) } }
      return refusalFields({ ...refused, detail: explained(operation, given, refused) })
    }
    const answer = await go(operation, { caller, input: input.output, signal }, passage)
    if (passage.ended?.aborted) return revoked
    if (!isRefused(answer)) return answer
    if (!known(operation, answer.reason)) return failed
    return refusalFields({ reason: answer.reason, detail: explained(operation, given, answer) })
  }

  /**
   * Der gemeinsame Weg beider Arten: Operation und Aufrufer prüfen, dann `passed`. Jeder Grund geht nur hinaus, wenn die
   * Operation ihn kennt. Eine Operation der anderen Art gibt es hier nicht.
   */
  async function through<Op extends AgentOperation, Answer extends object>(
    call: AnyCall,
    ofKind: (operation: AgentOperation) => operation is Op,
    go: Go<Op, Answer>
  ): Promise<Answer | Refused> {
    const operation = findOperation(operations, call.operation)
    if (!operation || !ofKind(operation)) return { reason: 'unknown-operation' }
    if ('reason' in call.caller) return { reason: call.caller.reason }
    const ended = endOf(call.caller)
    const asked = call.signal ?? new AbortController().signal
    const signal = ended ? AbortSignal.any([asked, ended]) : asked
    try {
      const caller = await admitted(operation, call.caller, call.folder, signal)
      if ('reason' in caller) return caller
      return await passed(operation, { caller, input: call.input, signal }, { ended }, go)
    } catch {
      return failed
    }
  }

  /** Der Weg eines Weiterrufs: `calls` und eigene Läufe statt des Eingangs, dann `passed`; mit `signal` ist er zu Ende. */
  async function onward<Op extends AgentOperation, Answer extends object>(
    call: OnwardCall,
    ofKind: (operation: AgentOperation) => operation is Op,
    go: Go<Op, Answer>
  ): Promise<Answer | Refused> {
    const { caller, signal } = call
    const operation = findOperation(operations, call.operation)
    if (!operation || !ofKind(operation)) return { reason: 'unknown-operation' }
    if (!call.calls.includes(operation.id)) return notNamed
    if (operation.callers === 'own-runs') return notYours
    if (signal.aborted) return failed
    const answer = passed(operation, call, { onward: true }, go).catch(() => failed)
    return untilAborted<Answer | Refused>(answer, signal, failed)
  }

  /**
   * Eine Erweiterung ruft für sich selbst (Art `plugin`): die Arbeit einer Kern-Erweiterung ohne Anfrage und jedes
   * Nutzer-Plugin. Die Umgebung nennt jeder Aufruf, `null` steht für das ganze Profil. Ist die Erweiterung für sie aus,
   * antwortet das Tor `extension-off`, ist sie nicht offen, `environment-not-open`; geht die Erweiterung währenddessen aus,
   * endet der Aufruf.
   */
  function forExtension(id: string): Onward<ExtensionOptions> {
    async function asPlugin<Op extends AgentOperation, Answer extends object>(
      [operation, input, options]: Parameters<Onward<ExtensionOptions>['call']>,
      ofKind: (operation: AgentOperation) => operation is Op,
      go: Go<Op, Answer>
    ): Promise<Answer | Refused> {
      const environment = options?.environment ?? undefined
      const callsNow = () => contributed?.callsOf?.(id, environment)
      const calls = callsNow()
      if (!contributed || !calls) return off
      if (environment !== undefined && !parts.isOpen?.(environment)) return notOpen
      const gone = new AbortController()
      const watched = contributed.onChange(() => {
        if (!callsNow()) gone.abort()
      })
      const signal = options?.signal ? AbortSignal.any([gone.signal, options.signal]) : gone.signal
      const answer = await onward(
        { operation, input, caller: { kind: 'plugin', id, environment }, calls, signal },
        ofKind,
        go
      )
      // Ein Strom läuft weiter; dass die Erweiterung ausgeht, merkt er selbst (`follow`).
      watched.dispose()
      return gone.signal.aborted ? off : answer
    }
    return {
      call: (...asked) => asPlugin<AgentCall, AgentApiAnswer>(asked, isCall, run),
      subscribe: (...asked) => asPlugin<AgentStream, AsyncIterable<StreamElement>>(asked, isStream, follow)
    }
  }

  /**
   * Was ein Aufrufer gerade sieht, in der Folge des Katalogs. Fragt nie nach dem Zugriff: Eine Liste legt keine
   * Anfrage an. Ein nicht erkannter Aufrufer hat keine Umgebung; für ihn zählt nur, welche Erweiterung läuft;
   * Operationen nur für eigene Läufe oder nur für den Menschen sieht er nicht.
   */
  function available(caller: Caller | NoCaller): OperationCatalog {
    const environment = 'reason' in caller ? undefined : caller.environment
    return operations.filter(
      (operation) => !closedTo(operation, caller) && handlerFor(operation.id, environment) !== undefined
    )
  }

  /** Die eine Antwort auf einen Aufruf; ein Strom ist hier `unknown-operation`. */
  const answer = (call: AnyCall): Promise<AgentApiAnswer> => through<AgentCall, AgentApiAnswer>(call, isCall, run)

  /**
   * Abonniert einen Strom, oder ergibt den Grund; ein Aufruf ist hier `unknown-operation`. Der Strom endet mit genau
   * einem letzten Element (`StreamElement`). Wer aufhört zu lesen, bricht `signal` ab.
   */
  async function subscribe(call: AnyCall): Promise<AsyncIterable<StreamElement> | Refused> {
    const stream = await through<AgentStream, AsyncIterable<StreamElement>>(call, isStream, follow)
    // Abbestellt, bevor er begann: kein Fehler, sondern dasselbe Ende wie später.
    const early = 'reason' in stream && stream.reason === failed.reason && call.signal?.aborted
    return early ? endedStream() : stream
  }

  return {
    /** Der ganze Katalog, auch mit ausgeschalteten Erweiterungen. */
    operations,
    available,
    /** Was die Anweisung des Servers `minimap` diesem Aufrufer über die Erweiterungen sagt; ohne `undefined`. */
    instructions(caller: Caller | NoCaller): string | undefined {
      if ('reason' in caller) return undefined
      const ids = available(caller).map(({ id }) => id)
      const { environment } = caller
      return (environment && contributed?.instructionsFor(environment, ids).join(' ')) || undefined
    },
    /** Meldet, dass `available` für einen Aufrufer jetzt anders antworten kann. */
    onAvailableChange: (listener: () => void): Disposable =>
      contributed?.onChange(listener) ?? { dispose: () => undefined },
    /** Eine Antwort für einen Aufrufer mit Token. */
    answer: (call: GateCall) => answer(call),
    /** Ein Strom für einen Aufrufer mit Token. */
    subscribe: (call: GateCall) => subscribe(call),
    /** Für eine Erweiterung, die ohne Anfrage ruft (agenten-zugriff/48); nur der Host der Erweiterungen reicht es ihr. */
    forExtension,
    /** Dieselben Schritte für ein Fenster (agenten-zugriff/43); nur die Route des Fensters erzeugt einen `Owner`. */
    forWindow: {
      answer: (call: GateCall<Owner>) => answer(call),
      subscribe: (call: GateCall<Owner>) => subscribe(call)
    }
  }
}

export type AgentApiGate = ReturnType<typeof createAgentApiGate>
