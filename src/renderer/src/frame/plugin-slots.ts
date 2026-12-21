/**
 * Die Beiträge der Renderer-Teile zu den Behältern des Rahmens (erweiterungen/05), als Daten ohne Vue: je
 * Erweiterung (`slotsOf` in `plugins/define.ts`) und für alle, die laufen, zusammengelegt (`mergeSlots`). Der Store
 * `plugin-slots` legt nur die zusammen, die der Schalter der Liste laufen lässt (erweiterungen/08).
 */
import type { AgentProfile } from '../../../shared/agent-profiles/model'
import type { SessionId } from '../../../shared/brands'
import type { SearchSource } from '../search/app-search'
import type { PluginAreaCount } from './ribbon-counts'

/**
 * Die eigene Ansicht einer Inhaltsart der Felder (erweiterungen/08, `contributes.paneKinds`): erst beim Öffnen
 * geladen; sie bekommt `path`, `pane` und `active`, meldet ihren Stand (`mode`, `ViewMode`) und `close`.
 */
export interface PaneKindView {
  readonly load: () => Promise<{ default: object }>
  /** Der Hinweis über dem Quelltext, wenn die Ansicht ihre Datei nicht darstellt; aus dem eigenen Katalog. */
  readonly banner: (mode: 'invalidAtStart' | 'tooLarge') => string
}

/**
 * Kopf und Teil unter dem Raster in der Ansicht eines Worktrees (`{ type: 'worktree' }`, erweiterungen/08; die
 * Worktrees). `top` bekommt `path` und `environmentPath` und bietet `focusHeading()`; `below` dazu `hidden` und
 * `ended` (die beendeten Sessions darin) und meldet `open` mit einer Session.
 */
export interface WorktreeViewParts {
  readonly top: object
  readonly below: object
}

/**
 * Teile des nativen Chats (native-agent-sessions/47), alle mit der Brücke des Chats (`useChatBridge`): `block`
 * zeigt einen Interaktionsblock (`block`, `live`), `items` die übrigen Interaktionen der Session am Ende des Verlaufs
 * (`sessionId`, `anchored`: die IDs der Blöcke im Verlauf), `composer` einen Eintrag im Plus-Menü (`sessionId`).
 */
export interface NativeChatParts {
  readonly block: object
  readonly items: object
  readonly composer: object
}

/**
 * Teile einer Terminal-Session (agent-driven-interactions/34): `header` steht im Sessionkopf (bekommt `sessionId`),
 * `openLink` öffnet einen Verweis in die App (`minimap:`) aus dem Terminal der Session `sessionId`. Es liest Stores,
 * keine Composables, und prüft selbst, ob das Ziel zu dieser Session gehört. Ohne sie tut ein solcher Verweis nichts.
 */
export interface TerminalSessionParts {
  readonly header: object
  readonly openLink: (sessionId: SessionId, uri: string) => void
}

/**
 * Der Austausch mit dem Studio (agent-driven-interactions/20): `offer` öffnet den Dialog „Zur Entscheidung stellen“
 * für einen Prototyp, `dialog` hängt das Studio ein. Ohne ihn fehlt der Eintrag im Menü eines Prototyps.
 */
export interface StudioOfferPart {
  readonly offer: (prototypeId: string) => void
  readonly dialog: object
}

/**
 * Eine Leiste in der rechten Seitenleiste (architecture/130; Git: die Git-Leiste): Ist sie offen (`open` liest
 * Stores, keine Composables), steht sie statt des Inhalts der Seitenleiste. Es gilt die erste offene.
 */
export interface RightBar {
  readonly open: () => boolean
  readonly component: object
}

/**
 * Was ein Feld aus einer Erweiterung zeigt (architecture/134; Git: die Prüfung einer Datei im Worktree, der Diff der
 * Git-Leiste, die Remote-Branches, dazu die Änderungen eines Tickets in seiner Prüfung). `LayoutPane.vue` und die
 * Prüfung eines Tickets importieren diese Komponenten nicht selbst. Je Art ein Lader (`() => import(…)`): Das Feld
 * lädt erst, wenn es eins gibt; zur Komponente macht ihn der Store `plugin-slots`.
 */
export type PluginPaneKind = 'worktreeReview' | 'gitDiff' | 'gitRemote' | 'ticketChanges'
export type PaneLoader = () => Promise<object>
export type PluginPanes = Readonly<Partial<Record<PluginPaneKind, PaneLoader>>>

/** Die Behälter, in der Folge der Liste; Komponenten als `object` (`plugins/define.ts`). */
export interface PluginSlots {
  /** Je Erweiterung die Fabrik ihrer Stores, die dem Hauptprozess folgen. */
  readonly followers: readonly (() => readonly { follow(): void }[])[]
  /** Je Erweiterung die Fabrik ihrer Quellen der Suche. */
  readonly searchSources: readonly (() => readonly SearchSource[])[]
  readonly statusItems: readonly object[]
  /** Teile des Abschnitts *Ohne laufende App (stdio)* der Gruppe „MCP-Server“ der Einstellungen. */
  readonly stdioSettings: readonly object[]
  /** Je Ribbon-Bereich seine Liste in der Seitenleiste. */
  readonly sidebarLists: readonly (readonly [area: string, list: object])[]
  /** Je Ribbon-Bereich sein Zähler. */
  readonly ribbonCounts: Readonly<Record<string, () => PluginAreaCount>>
  readonly sessionOverviewItems: readonly object[]
  /** Knöpfe in der Leiste über dem Raster. */
  readonly overviewButtons: readonly object[]
  /** Die Agenten der Workflows: die der ersten Erweiterung, die welche bietet. */
  readonly agentProfiles: (() => readonly AgentProfile[]) | undefined
  /** Je Inhaltsart der Felder (Name im Register) ihre Ansicht. */
  readonly paneKinds: readonly (readonly [kind: string, view: PaneKindView])[]
  /** Rückfragen über dem offenen Dialog der Umgebung. */
  readonly dialogs: readonly object[]
  /** Hinweise an einem Ticket in Board, Details und Kopie; sie bekommen `ticket` mit `worktree`. */
  readonly ticketHints: readonly object[]
  /** Hinweise an einem Feature im Kopf seines Boards; sie bekommen `feature` mit `id`. */
  readonly featureHints: readonly object[]
  /** Die Ansicht eines Worktrees: die der ersten Erweiterung, die eine bietet. */
  readonly worktreeView: WorktreeViewParts | undefined
  /** Die Teile des nativen Chats: die der ersten Erweiterung, die welche bietet. */
  readonly nativeChat: NativeChatParts | undefined
  /** Die Teile einer Terminal-Session: die der ersten Erweiterung, die welche bietet. */
  readonly terminalSession: TerminalSessionParts | undefined
  /** Der Austausch mit dem Studio: der der ersten Erweiterung, die ihn bietet. */
  readonly studioOffer?: StudioOfferPart | undefined
  /** Leisten der rechten Seitenleiste. */
  readonly rightBars: readonly RightBar[]
  /** Je Art eines Feldes die Komponente der ersten Erweiterung, die eine bietet. */
  readonly panes: PluginPanes
}

/** Die Beiträge mehrerer Erweiterungen in einem, in ihrer Folge. */
export function mergeSlots(list: readonly PluginSlots[]): PluginSlots {
  return {
    followers: list.flatMap((one) => one.followers),
    searchSources: list.flatMap((one) => one.searchSources),
    statusItems: list.flatMap((one) => one.statusItems),
    stdioSettings: list.flatMap((one) => one.stdioSettings),
    sidebarLists: list.flatMap((one) => one.sidebarLists),
    ribbonCounts: Object.fromEntries(list.flatMap((one) => Object.entries(one.ribbonCounts))),
    sessionOverviewItems: list.flatMap((one) => one.sessionOverviewItems),
    overviewButtons: list.flatMap((one) => one.overviewButtons),
    agentProfiles: list.find((one) => one.agentProfiles)?.agentProfiles,
    paneKinds: list.flatMap((one) => one.paneKinds),
    dialogs: list.flatMap((one) => one.dialogs),
    ticketHints: list.flatMap((one) => one.ticketHints),
    featureHints: list.flatMap((one) => one.featureHints),
    worktreeView: list.find((one) => one.worktreeView)?.worktreeView,
    nativeChat: list.find((one) => one.nativeChat)?.nativeChat,
    terminalSession: list.find((one) => one.terminalSession)?.terminalSession,
    studioOffer: list.find((one) => one.studioOffer)?.studioOffer,
    rightBars: list.flatMap((one) => one.rightBars),
    panes: Object.assign({}, ...list.map((one) => one.panes).reverse()) as PluginPanes
  }
}
