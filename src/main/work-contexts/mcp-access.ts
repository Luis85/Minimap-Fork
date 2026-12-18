/**
 * Das Gateway des optionalen lokalen MCP-Zugangs (M15, Ticket 69; D18, D19, D25, D28, D29,
 * ADR 0029), nach dem Muster des Studio-Werkzeugs (ADR 0024, Korrektur Q45).
 *
 * Ohne ausdrückliche Aktivierung geschieht nichts: keine Pipe, keine Datei, kein Zugriff. Der
 * Nutzer aktiviert den Zugang für genau eine Terminal-Session seines Ordners; das ergibt ein
 * einmaliges Token in einer Datei für `--mcp-config` in den App-Daten, mit festem Pfad je Session
 * (wie beim Studio-Werkzeug: Eine Session nimmt den Pfad ihres ersten Starts mit). Konfiguration von
 * Claude Code oder einem anderen Anbieter ändert Minimap dabei nicht. Verbunden ist die Bindung erst,
 * wenn ein MCP-Prozess das Token über eine Verbindung der Pipe einlöst. Der Nachweis ist der Besitz
 * dieses Tokens, das nur in der privaten Datei steht; Arbeitsordner und Elternprozess (`verify`, PID
 * laut `claude agents`) meldet der Prozess selbst, sie sind nur eine Plausibilitätsprüfung (D29: Grenze
 * gegenüber fremden lokalen Prozessen). Danach ist diese Verbindung die Autorität; die Datei verliert
 * ihr Token. Eine zweite Verbindung, ein anderes Terminal oder eine andere Session erben nichts.
 *
 * Wer der Agent ist, bestimmt allein die Bindung. Das Konto ist für Terminals nicht bestätigt
 * (Forschung 46); die Identität trägt darum ein Konto je Bindung (`mcp:<id>`), das keiner nativen
 * Identität und keiner späteren Bindung gleichen kann. Rechte gibt erst eine gewöhnliche
 * Sessionfreigabe am Stand; Lesen, Historie, Vorschläge und Konflikte laufen über dieselben
 * Werkzeuge (`createAgentTools`) und dieselbe zentrale Prüfung wie bei nativen Agenten. Widerruf,
 * Ersetzen oder das Ende der Verbindung beenden die Bindung samt ihren Freigaben; danach ist die
 * Identität ungeklärt und die Prüfung lehnt jeden Zugriff ab, auch auf feste und frühere Fassungen.
 */
import type { AbsolutePath } from '../../shared/brands'
import { containsPath, type PathPlatform } from '../../shared/path-containment'
import type { NewGrant } from '../../shared/work-contexts/access'
import type { WorkContextAccess } from '../../shared/work-contexts/model'
import {
  MCP_REDEEM_WINDOW_MS,
  mcpCallOf,
  mcpPipeRequestSchema,
  workContextMcpConfig,
  type McpBinding,
  type McpBindingState,
  type McpRefusal,
  type McpServerCommand
} from '../../shared/work-contexts/mcp-access'
import * as v from 'valibot'
import type { StudioPipeListener, StudioPipePeer } from '../ports/studio-tool'
import type { WorkContextMcpHost } from '../ports/work-context-mcp'
import { createAgentTools } from './agent-tools'
import { recipientOf, type Identity } from './sessions'
import type { WorkContexts } from './work-contexts'

interface McpAccessParts {
  contexts: Pick<WorkContexts, 'as' | 'loadSource' | 'grant' | 'revoke'>
  /** Pipe und Dateien; fehlt er oder kann der Build keinen MCP-Prozess starten, bleibt der Textweg. */
  host: WorkContextMcpHost | undefined
  /** Wie bei den nativen Werkzeugen: meldet offenen Fenstern neue Revisionen und Vorschläge. */
  broadcast?: Parameters<typeof createAgentTools>[0]['broadcast']
  now(): number
  /** Ein neues Token: 32 zufällige Bytes. */
  token(): string
  /** Eine neue UUID: Bindung und Kennung je Verbindung. */
  id(): string
  platform: PathPlatform
  /** Eine Terminal-Session dieses Ordners, die MCP tragen kann, mit Instanz und Arbeitsordner; sonst keine. */
  terminalOf(environment: AbsolutePath, session: string): Promise<{ instance: string; cwd: string } | undefined>
  /** Passt der Elternprozess des MCP-Prozesses zum Prozess der Session? Ohne Nachweis nicht. */
  verify(session: string, ppid: number): Promise<boolean>
  /** Die Bindungen eines Ordners haben sich geändert. */
  changed?: ((environment: string) => void) | undefined
}

interface Binding {
  id: string
  environment: AbsolutePath
  session: string
  instance: string
  cwd: string
  token: string
  state: McpBindingState
  created: number
  expiresAt: number
  /** Schon in Prüfung: Ein zweites Einlösen zählt als Wiederholung. */
  claimed: boolean
  config?: string | undefined
  /** Der Inhalt der Datei ohne Token: Er bleibt stehen, damit eine Session mit diesem Pfad weiterläuft. */
  disarmed: string
  /** Die Sessionfreigaben, die über diese Bindung erteilt wurden. */
  grants: { context: string; grant: string }[]
}

type Answer = { reply: unknown } | { reason: McpRefusal }
type Activation = { value: McpBinding } | { reason: 'unavailable' | 'not-terminal' | 'no-environment' }
/** Ohne Ordner des Fensters gibt es nichts zu binden. */
const noEnvironment = { reason: 'no-environment' } as const

const FINAL: readonly McpBindingState[] = ['ended', 'revoked', 'expired']
const unclear = { reason: 'denied', cause: 'unclear-identity' } as const
/** Ein fester Pfad je Session; eine Session-ID ist eine UUID und passt in den Schlüssel. */
const keyOf = (session: string) => `wc-${session}`

/** Die Identität einer verbundenen Bindung; Instanz und Konto gleichen keiner nativen Bindung. */
const identityOf = (binding: Binding): Identity => ({
  sessionId: binding.session,
  providerId: `mcp:${binding.instance}`,
  accountId: `mcp:${binding.id}`
})

const view = (binding: Binding): McpBinding => ({
  id: binding.id,
  session: binding.session,
  state: binding.state,
  created: binding.created,
  ...(binding.state === 'waiting' && binding.config ? { config: binding.config } : {})
})

export function createMcpAccess(parts: McpAccessParts) {
  const { contexts, host } = parts
  const bindings = new Map<string, Binding>()
  let listening: Promise<StudioPipeListener | undefined> | undefined

  const live = (environment: string, session: string): Binding | undefined =>
    [...bindings.values()].find(
      (binding) => binding.environment === environment && binding.session === session && binding.state === 'connected'
    )
  const bindingOf = (environment: string, session: string): Identity | undefined => {
    const binding = live(environment, session)
    return binding && identityOf(binding)
  }
  const tools = createAgentTools({
    contexts,
    bindingOf,
    // Werkzeuge nur über eine verbundene Bindung; sonst bleibt der Textweg.
    channel: async (caller) => (live(caller.environment, caller.sessionId) ? 'confirmed' : 'unsupported'),
    broadcast: parts.broadcast
  })

  /** Nimmt das Token aus der Datei der Session; Pfad und Server bleiben. */
  const disarm = (binding: Binding) => host?.writeConfig(keyOf(binding.session), binding.disarmed)

  /** Beendet eine Bindung: Token aus der Datei, Freigaben widerrufen, Ordner benachrichtigen. */
  async function end(binding: Binding, state: 'ended' | 'revoked' | 'expired'): Promise<void> {
    if (FINAL.includes(binding.state)) return
    binding.state = state
    await disarm(binding)
    const granted = binding.grants.splice(0)
    // Ein Fehler des Bestands hält das Ende nicht auf: Ohne Bindung ist die Identität ohnehin ungeklärt.
    const revoke = ({ context, grant }: Binding['grants'][number]) =>
      contexts.revoke(binding.environment, context, grant).catch(() => undefined)
    await Promise.all(granted.map(revoke))
    parts.changed?.(binding.environment)
  }

  /** Ein Token, das nicht rechtzeitig eingelöst wurde, gilt als abgelaufen. */
  async function expire(binding: Binding): Promise<void> {
    if (binding.state === 'waiting' && parts.now() > binding.expiresAt) await end(binding, 'expired')
  }

  function listen(): Promise<StudioPipeListener | undefined> {
    listening ??= (host?.listen(connect) ?? Promise.resolve(undefined)).then((result) =>
      result && 'address' in result ? result : undefined
    )
    return listening
  }

  async function activate(environment: AbsolutePath | undefined, session: string): Promise<Activation> {
    if (!environment) return noEnvironment
    const server = host?.server
    if (!host || !server) return { reason: 'unavailable' }
    const terminal = await parts.terminalOf(environment, session)
    if (!terminal) return { reason: 'not-terminal' }
    // Eine neue Aktivierung ersetzt die bisherige derselben Session; deren Token gilt nicht mehr.
    await Promise.all(
      [...bindings.values()]
        .filter((binding) => binding.environment === environment && binding.session === session)
        .map((binding) => end(binding, 'revoked'))
    )
    const listener = await listen()
    return listener ? issue(environment, session, terminal, host, server, listener.address) : { reason: 'unavailable' }
  }

  /** Ein neues Token in einer neuen Datei; die Bindung wartet auf das Einlösen. */
  async function issue(
    environment: AbsolutePath,
    session: string,
    terminal: { instance: string; cwd: string },
    configs: WorkContextMcpHost,
    server: McpServerCommand,
    address: string
  ): Promise<Activation> {
    const id = parts.id()
    const token = parts.token()
    const now = parts.now()
    const config = await configs.writeConfig(keyOf(session), workContextMcpConfig(server, address, token))
    if (typeof config !== 'string') return { reason: 'unavailable' }
    const binding: Binding = {
      id,
      environment,
      session,
      ...terminal,
      token,
      state: 'waiting',
      created: now,
      expiresAt: now + MCP_REDEEM_WINDOW_MS,
      claimed: false,
      config,
      disarmed: workContextMcpConfig(server, address, ''),
      grants: []
    }
    bindings.set(id, binding)
    parts.changed?.(environment)
    return { value: view(binding) }
  }

  /** Einlösen: Token, Frist, Arbeitsordner und Herkunft; erst dann ist die Verbindung die Autorität. */
  async function redeem(message: { token: string; ppid: number; cwd: string }): Promise<Binding | McpRefusal> {
    if (!message.token) return 'no-token'
    const binding = [...bindings.values()].find((candidate) => candidate.token === message.token)
    if (!binding) return 'unknown-token'
    await expire(binding)
    const early = stateRefusal(binding)
    if (early) return early
    binding.claimed = true
    const proof = await origin(binding, message)
    if (proof) return refuse(binding, proof)
    // Ein Widerruf während der Prüfung gewinnt.
    if (binding.state !== 'waiting') return 'revoked'
    binding.state = 'connected'
    // Das Token steht nicht länger in der Datei.
    await disarm(binding)
    parts.changed?.(binding.environment)
    return binding
  }

  /** Was der Zustand zu einem Einlösen sagt: nichts, solange das Token wartet und frei ist. */
  function stateRefusal(binding: Binding): McpRefusal | undefined {
    if (binding.state === 'revoked' || binding.state === 'expired') return binding.state
    return binding.claimed || binding.state !== 'waiting' ? 'replay' : undefined
  }

  /** Arbeitsordner und Elternprozess des MCP-Prozesses gegen die Session; nichts, wenn beide passen. */
  async function origin(binding: Binding, message: { ppid: number; cwd: string }): Promise<McpRefusal | undefined> {
    if (!containsPath(binding.cwd, message.cwd, parts.platform)) return 'wrong-environment'
    return (await parts.verify(binding.session, message.ppid).catch(() => false)) ? undefined : 'unverified'
  }

  /** Ein gescheiterter Nachweis verbraucht das Token: Wer es kennt, ist nicht die Session. */
  async function refuse(binding: Binding, reason: McpRefusal): Promise<McpRefusal> {
    await end(binding, 'revoked')
    return reason
  }

  /** Eine Verbindung an der Pipe: einmal einlösen, dann aufrufen. */
  function connect(): StudioPipePeer {
    let bound: Binding | undefined
    // Je Verbindung eine eigene Kennung: Aufruf-IDs beginnen bei jeder Verbindung von vorn.
    const nonce = parts.id()
    async function answer(message: unknown): Promise<Answer> {
      const read = v.safeParse(mcpPipeRequestSchema, message)
      if (!read.success) return { reason: 'invalid' }
      const request = read.output
      if (request.op === 'redeem') {
        if (bound) return { reason: 'already-bound' }
        const redeemed = await redeem(request)
        if (typeof redeemed === 'string') return { reason: redeemed }
        bound = redeemed
        return { reply: { bound: true } }
      }
      if (!bound) return { reason: 'not-bound' }
      if (bound.state !== 'connected') return { reason: bound.state === 'revoked' ? 'revoked' : 'ended' }
      const input = mcpCallOf(request.tool, request.input)
      if (!input) return { reason: 'unknown-tool' }
      const caller = { environment: bound.environment, sessionId: bound.session, call: `${nonce}:${request.id}` }
      return { reply: await tools.call(caller, input) }
    }
    return {
      async receive(message) {
        const id = v.is(mcpPipeRequestSchema, message) ? message.id : null
        return { id, ...(await answer(message)) }
      },
      closed() {
        // Die Verbindung ist die Autorität: Bricht sie ab, endet die Bindung.
        if (bound) void end(bound, 'ended')
      }
    }
  }

  return {
    activate,
    async revoke(
      environment: AbsolutePath | undefined,
      id: string
    ): Promise<{ value: McpBinding } | { reason: 'not-found' | 'no-environment' }> {
      if (!environment) return noEnvironment
      const binding = bindings.get(id)
      if (binding?.environment !== environment) return { reason: 'not-found' }
      await end(binding, 'revoked')
      return { value: view(binding) }
    },
    async list(environment: AbsolutePath | undefined): Promise<McpBinding[]> {
      const own = [...bindings.values()].filter((binding) => binding.environment === environment)
      await Promise.all(own.map(expire))
      return own.map(view)
    },
    /** Eine Sessionfreigabe für die verbundene Bindung; ohne Verbindung bleibt die Identität ungeklärt. */
    async grant(
      environment: AbsolutePath | undefined,
      context: string,
      id: string,
      use: NewGrant['use']
    ): Promise<WorkContextAccess<{ grant: string }>> {
      if (!environment) return noEnvironment
      const binding = bindings.get(id)
      if (binding?.environment !== environment || binding.state !== 'connected') return unclear
      // Je Stand eine Freigabe: Ein zweiter Klick erteilt keine weitere.
      const known = binding.grants.find((item) => item.context === context)
      if (known) return { value: { grant: known.grant } }
      const recipient = recipientOf(identityOf(binding))
      const granted = await contexts.grant(environment, context, { scope: 'session', use, recipient })
      if (!('value' in granted)) return granted
      // Endete die Bindung inzwischen, gilt auch diese Freigabe nicht.
      if (binding.state !== 'connected') {
        await contexts.revoke(environment, context, granted.value.id)
        return unclear
      }
      binding.grants.push({ context, grant: granted.value.id })
      return { value: { grant: granted.value.id } }
    },
    bindingOf,
    connect,
    /** Beim Beenden: Bindungen enden, ihre Freigaben werden widerrufen, solange der Bestand offen ist. */
    shutdown(): Promise<void> | void {
      // Ohne offene Bindung hält der Zugang das Beenden nicht auf.
      const open = [...bindings.values()].filter((binding) => !FINAL.includes(binding.state))
      if (open.length) return Promise.all(open.map((binding) => end(binding, 'ended'))).then(() => undefined)
    },
    dispose() {
      void listening?.then((listener) => listener?.dispose())
    }
  }
}

export type McpAccess = ReturnType<typeof createMcpAccess>
