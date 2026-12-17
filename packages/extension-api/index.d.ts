/**
 * `@minimap/extension-api`: die API v1 für Erweiterungen von Minimap (erweiterungen/09, Q15, Q21), für Autoren.
 * Ohne Importe, damit das Paket für sich steht. Die Quelle im Host ist `src/shared/extension-api/api.ts`; der Test
 * `tests/unit/shared/extension-api/package.test.ts` hält beide gleich (der Host erfüllt, was hier steht).
 *
 * Die Sicherheitsgurte der API (kein Schreiben unter `.claude/`, in `.mcp.json` und `CLAUDE.md`, `update` nur mit
 * `expect`, kein Terminal, keine Benachrichtigung, kein Ton) halten ehrliche Erweiterungen. Sie sind kein
 * Sicherheitsrand: Ein Haupt-Teil läuft mit Node, ein Renderer-Teil im Fenster.
 *
 * Kein Semver-Versprechen vor einer öffentlichen Veröffentlichung; jede Änderung steht in `docs/breaking-changes.md`
 * von Minimap (Q27).
 */

/** Ein Ergebnis, das nicht ging, mit einem Grund aus der Menge `R`. */
export interface Refusal<R extends string> {
  readonly reason: R
}

/** Wieder abmelden; zweimal schadet nicht. */
export type Unsubscribe = () => void

export interface FileText {
  readonly text: string
  readonly version: string
}

export type ReadReason = 'not-open' | 'missing' | 'not-a-file' | 'outside' | 'too-large' | 'not-text' | 'failed'

export type UpdateReason =
  | 'expect-required'
  | 'blocked'
  | ReadReason
  | 'locked'
  | 'changed'
  | 'exists'
  | 'denied'
  | 'no-space'
  | 'read-only'

/** Pflicht bei `update`: die gelesene `version`, oder `'absent'` für eine neue Datei. */
export type Expectation = { readonly version: string } | 'absent'

export interface FilesApi {
  read(environment: string, entry: string): Promise<FileText | Refusal<ReadReason>>
  update(
    environment: string,
    entry: string,
    text: string,
    options: { readonly expect: Expectation }
  ): Promise<{ readonly version: string } | Refusal<UpdateReason>>
  follow(environment: string, entry: string, handler: (state: FileText | Refusal<ReadReason>) => void): Unsubscribe
  poll(
    environment: string,
    entry: string,
    handler: (state: FileText | Refusal<ReadReason>) => void,
    options?: { readonly everyMs?: number }
  ): Unsubscribe
}

export type SessionWord = 'needs-you' | 'free' | 'running' | 'ended' | 'unknown'

export interface SessionInfo {
  readonly id: string
  readonly status: SessionWord
  readonly title?: string | undefined
}

export interface SessionsApi {
  list(environment: string): Promise<{ readonly sessions: readonly SessionInfo[] } | Refusal<'not-open'>>
  status(
    environment: string,
    sessionId: string
  ): Promise<{ readonly status: SessionWord } | Refusal<'not-open' | 'unknown'>>
  start(
    environment: string,
    options: { readonly template: string }
  ): Promise<{ readonly asked: true } | Refusal<'not-open' | 'unknown-template'>>
}

export interface TicketInfo {
  readonly path: string
  readonly feature: string
  readonly number: string
  readonly title: string
  readonly type: string
  readonly status: string
  readonly stage: string
  readonly markdown: string
  readonly hash: string
}

export type TicketChange =
  | { kind: 'stage'; stage: string }
  | { kind: 'criterion'; index: number; label: string; checked: boolean }
  | { kind: 'addCriterion'; label: string }
  | { kind: 'removeCriterion'; index: number; label: string }
  | { kind: 'resolve' }
  | { kind: 'reopen' }
  | { kind: 'archive' }
  | { kind: 'restore' }
  | { kind: 'addReference'; path: string }
  | { kind: 'removeReference'; path: string }
  | { kind: 'linkSession'; sessionId: string; stage?: string | undefined }
  | { kind: 'unlinkSession'; sessionIds: string[] }
  | { kind: 'status'; status: 'needs-triage' | 'needs-info' | 'ready-for-agent' | 'ready-for-human' | 'wontfix' }

export type TicketReason =
  | 'not-open'
  | 'changed'
  | 'blocked'
  | 'criteria'
  | 'closed'
  | 'column'
  | 'triage'
  | 'outside'
  | 'unsupported'
  | 'gone'
  | 'limit'
  | 'sunset'
  | 'missing'
  | 'failed'

export interface TicketsApi {
  list(environment: string): Promise<{ readonly tickets: readonly TicketInfo[] } | Refusal<'not-open'>>
  read(environment: string, path: string): Promise<{ readonly ticket: TicketInfo } | Refusal<'not-open' | 'missing'>>
  writeTicket(
    environment: string,
    path: string,
    options: { readonly hash: string; readonly change: TicketChange }
  ): Promise<{ readonly ticket: TicketInfo } | Refusal<TicketReason>>
}

export interface CommandsApi {
  run(id: string): Promise<{ readonly ran: true } | Refusal<'no-window' | 'unknown-command'>>
}

export type SettingValue = boolean | number | string

export interface SettingsApi {
  get(environment?: string): Promise<Readonly<Record<string, SettingValue>>>
  set(
    key: string,
    value: SettingValue,
    environment?: string
  ): Promise<{ readonly saved: true } | Refusal<'unknown-setting' | 'invalid-value' | 'not-open' | UpdateReason>>
}

export interface DataApi {
  loadData(): Promise<{ readonly data: Readonly<Record<string, unknown>> } | Refusal<'unreadable'>>
  saveData(data: Readonly<Record<string, unknown>>): Promise<{ readonly saved: true } | Refusal<'failed' | 'too-large'>>
}

export interface ExtensionLogger {
  error(text: string): void
  warn(text: string): void
  info(text: string): void
  debug(text: string): void
}

export interface EnvironmentApi {
  active(): Promise<{ readonly environment: string } | Refusal<'none'>>
}

/** Die Nutzlast je Ereignis des Kerns (Katalog: `docs/ereignisse.md` von Minimap). */
export interface CoreEventPayloads {
  'session.status-changed': { readonly sessionId: string; readonly status: 'needs-you' | 'free' | 'running' }
  'session.ended': { readonly sessionId: string }
  'ticket.created': { readonly environment: string; readonly ticket: string }
  'ticket.moved': { readonly environment: string; readonly ticket: string; readonly from: string; readonly to: string }
  'environment.opened': { readonly environment: string }
  'environment.closed': { readonly environment: string }
  'terminal.ended': {
    readonly terminalId: string
    readonly kind: 'attach' | 'start' | 'direct' | 'shell'
    readonly end: 'exited' | 'killed' | 'open-failed' | 'start-timeout' | 'host-lost'
  }
  'files.changed': { readonly environment: string; readonly folder: string }
}

export type CoreEventName = keyof CoreEventPayloads

/** Ein Ereignis mit Hülle; `id` ist der Cursor für `since`. */
export interface CoreEvent<N extends CoreEventName = CoreEventName> {
  readonly name: N
  readonly id: string
  readonly at: number
  readonly payload: CoreEventPayloads[N]
}

export interface EventsApi {
  on<N extends CoreEventName>(name: N, handler: (event: CoreEvent<N>) => void): () => void
  since(cursor: string): Promise<{ events: CoreEvent[]; more: boolean } | { reason: 'expired' }>
}

export interface ExtensionApi {
  readonly id: string
  readonly files: FilesApi
  readonly sessions: SessionsApi
  readonly tickets: TicketsApi
  readonly commands: CommandsApi
  readonly settings: SettingsApi
  readonly data: DataApi
  readonly logger: ExtensionLogger
  readonly environment: EnvironmentApi
  readonly events: EventsApi
}

/** Was jeder Code der Erweiterung beim ersten Gebrauch bekommt (Q17). */
export interface ExtensionContext {
  readonly api: ExtensionApi
  own(dispose: () => void): void
}

/** Was ein Bündel exportiert: `export default defineExtension({ … })`. */
export interface ExtensionModule {
  activate?(context: ExtensionContext): void | Promise<void>
  readonly commands?: Readonly<Record<string, (context: ExtensionContext) => void | Promise<void>>>
  deactivate?(): void
}

/** Erklärt eine Erweiterung; gibt sie unverändert zurück, nur für die Typen. */
export declare function defineExtension<const M extends ExtensionModule>(extension: M): M
