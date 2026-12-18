/**
 * Der vertrauenswürdige App-Rahmen einer Custom-Seite im Hauptprozess
 * (agent-driven-interactions/04, bedienung.md, sicherheit.md): Er öffnet den
 * Gast einer Frage im eigenen Browser-Host (Policy aus 03), hält die lokale
 * Auswahl, die der Gast vorschlägt, und macht erst aus einer Aktion des Nutzers
 * im Rahmen eine Antwort über den Controller.
 *
 * Ein Besitzer je Frage: Jede Frage hat höchstens einen Gast, und er gehört
 * genau einem Fenster. Öffnet ein zweites Fenster dieselbe Frage oder kommt
 * eine neue Fassung, endet der bisherige Gast; seine Instanz gilt nicht mehr.
 * Ein Vorschlag zählt nur von der Instanz des aktiven Gastes und nur für die
 * Fassung, die er zeigt. Gesendet wird nur aus dem Fenster, das die Frage
 * zuletzt geöffnet hat, und nur für die Fassung, die es zeigt; das gilt auch,
 * wenn der Gast nicht laden konnte.
 */
import { join } from 'node:path'
import type { Refused } from '../../shared/file-problem'
import type { BrowserReason } from '../../shared/browser'
import { optionOfProposal, pageOf } from '../../shared/interactions/custom-page'
import { frameItemOf, submissionOf, type FrameItem, type FrameSend } from '../../shared/interactions/frame'
import type { GuestProposal } from '../../shared/interactions/guest-bridge'
import type { InteractionId } from '../../shared/interactions/ids'
import { isDue, type Interaction } from '../../shared/interactions/interaction'
import { refuse, type Refusal } from '../../shared/interactions/reasons'
import type { StoredController } from '../interaction-mcp'
import type { BrowserHost, Geometry } from '../ports/browser-host'
import type { Disposable } from '../ports/disposable'
import type { Page } from '../ports/page'

/** Das Fenster, dem ein Gast gehört; endet es, enden seine Gäste. */
type BrowserOwner = Pick<Page, 'id' | 'isDestroyed'>

interface FrameParts {
  controller: Pick<StoredController, 'book' | 'submit' | 'interactionsOf' | 'onChange'>
  /** Der eigene Browser-Host der Interaktionsseiten (`createInteractionPolicy`); ohne öffnet kein Gast. */
  host?: BrowserHost
  /** Eine neue Instanz: eine Kennung nach `ID_PATTERN`, die auch als Tab-ID taugt. */
  newInstance(): string
  /** Ein Fenster bekam einen Gast; der Zusammenbau schließt dessen Gäste, wenn das Fenster endet. */
  opened?(owner: BrowserOwner): void
  /** Die Uhr für das Ablaufdatum; ohne `Date.now`. */
  now?(): number
}

/** Der aktive Gast einer Frage: Instanz, gezeigte Fassung und das Fenster, dem er gehört. */
interface Guest {
  instance: string
  version: number
  owner: BrowserOwner
}

/** Die lokale Auswahl zu einer Fassung; sie geht nie an den Agenten, bis der Nutzer sendet. */
interface Draft {
  version: number
  optionId: string
}

/** Ein Grund des Vertrags oder, beim Öffnen des Gastes, des Browser-Hosts. */
type FrameRefusal = Refusal | Refused<BrowserReason>

export function createInteractionFrame(parts: FrameParts) {
  const { controller, host } = parts
  const guests = new Map<InteractionId, Guest>()
  /**
   * Welches Fenster eine Frage zeigt und in welcher Fassung; gilt auch, wenn ihr
   * Gast nicht öffnen konnte: Ablehnen und eigene Antwort bleiben dann möglich.
   */
  const shown = new Map<InteractionId, { owner: BrowserOwner; version: number }>()
  const instances = new Map<string, InteractionId>()
  const drafts = new Map<InteractionId, Draft>()
  const listeners = new Set<(environmentId: string) => void>()
  const changed = (environmentId: string) => {
    for (const listener of [...listeners]) listener(environmentId)
  }

  const interactionOf = (id: string): Interaction | undefined => controller.book().interactions[id]

  const now = parts.now ?? Date.now

  /** Die Auswahl der gezeigten Fassung; eine beantwortete, geschlossene oder fällige Frage hat keine mehr. */
  function draftOf(interaction: Interaction): string | undefined {
    const draft = drafts.get(interaction.id)
    if (interaction.state !== 'pending' || isDue(interaction, now())) return undefined
    return draft?.version === interaction.version ? draft.optionId : undefined
  }

  /** Beendet den Gast einer Frage; die Auswahl bleibt, solange ihre Fassung gilt. */
  function retire(id: InteractionId): Promise<void> {
    const guest = guests.get(id)
    if (!guest) return Promise.resolve()
    guests.delete(id)
    instances.delete(guest.instance)
    return host?.close(guest.instance) ?? Promise.resolve()
  }

  /**
   * Die Fragen einer Umgebung im Rahmen, ohne geschlossene. Eine abgelaufene
   * bleibt mit ihrem Zustand sichtbar, zählt aber nicht als offen (`shownInFrame`).
   */
  const listed = (interactions: readonly Interaction[]): FrameItem[] =>
    interactions
      .filter((interaction) => interaction.state !== 'closed')
      .flatMap((interaction) => frameItemOf(interaction, draftOf(interaction)) ?? [])

  function items(environmentId: string): FrameItem[] {
    return listed(controller.interactionsOf(environmentId))
  }

  /**
   * Die Fragen eines Fensters: die Ordner `roots` lädt der Rahmen aus dem
   * Speicher, dazu zählt jede geladene Frage, deren Arbeitsordner `within`
   * annimmt (ein Unterordner, eine andere Schreibung desselben Ordners).
   */
  function itemsWithin(roots: readonly string[], within: (environmentId: string) => boolean): FrameItem[] {
    for (const root of roots) controller.interactionsOf(root)
    return listed(
      Object.values(controller.book().interactions).filter((interaction) => within(interaction.owner.environmentId))
    )
  }

  /**
   * Öffnet den Gast der aktiven Fassung für dieses Fenster, oder gibt den
   * vorhandenen zurück. Ein Gast eines anderen Fensters oder einer älteren
   * Fassung endet vorher.
   */
  async function open(owner: BrowserOwner, id: InteractionId): Promise<{ tabId: string } | FrameRefusal> {
    const interaction = interactionOf(id)
    const page = interaction && pageOf(interaction)
    if (!interaction || !page) return refuse('unauthorized')
    shown.set(id, { owner, version: interaction.version })
    parts.opened?.(owner)
    if (!host) return refuse('unavailable')
    const current = guests.get(id)
    if (current?.owner.id === owner.id && current.version === interaction.version) return { tabId: current.instance }
    await retire(id)
    const instance = parts.newInstance()
    const guest: Guest = { instance, version: interaction.version, owner }
    guests.set(id, guest)
    instances.set(instance, id)
    const { workdir = interaction.owner.environmentId } = interaction.owner
    const root = join(workdir, ...page.package.split('/'))
    const address = { kind: 'file' as const, root, entry: page.entry, isolation: instance }
    const opened = await host.open(owner, { tabId: instance, slot: 0, address })
    if (guests.get(id) !== guest) return refuse('conflict')
    if (!('reason' in opened)) return { tabId: instance }
    await retire(id)
    return opened
  }

  /** Ein Vorschlag des Gastes: nur von der aktiven Instanz, für die Fassung, die sie zeigt. */
  function propose(instance: string, proposal: GuestProposal): void {
    const id = instances.get(instance)
    const guest = id && guests.get(id)
    const interaction = id && interactionOf(id)
    if (!id || !guest || guest.instance !== instance || interaction?.version !== guest.version) return
    const page = pageOf(interaction)
    const optionId = page && optionOfProposal(page, proposal)
    if (!optionId || interaction.state !== 'pending' || isDue(interaction, now())) return
    // Dieselbe Auswahl noch einmal ändert nichts und meldet nichts.
    const before = drafts.get(id)
    if (before?.version === guest.version && before.optionId === optionId) return
    drafts.set(id, { version: guest.version, optionId })
    changed(interaction.owner.environmentId)
  }

  /** Eine Aktion des Nutzers im Rahmen: nur aus dem Fenster, das die Frage zeigt, für die Fassung, die es zeigt. */
  function send(owner: BrowserOwner, id: InteractionId, action: FrameSend): FrameItem | FrameRefusal {
    const interaction = interactionOf(id)
    const view = shown.get(id)
    if (!interaction || view?.owner.id !== owner.id) return refuse('unauthorized')
    if (view.version !== action.version || interaction.version !== action.version) return refuse('conflict')
    const raw = submissionOf(interaction, action, draftOf(interaction))
    if (!('submission' in raw)) return raw
    const sent = controller.submit(id, raw.submission)
    if ('reason' in sent) return sent
    const after = interactionOf(id)
    return (after && frameItemOf(after, draftOf(after))) ?? refuse('unavailable')
  }

  /** Die Fläche des Gastes, nur für das Fenster, dem er gehört. */
  function place(owner: BrowserOwner, id: InteractionId, geometry: Geometry): void {
    const guest = guests.get(id)
    if (guest?.owner.id === owner.id) host?.place(guest.instance, geometry)
  }

  /** Das Fenster schließt den Rahmen: sein Gast endet, die Auswahl bleibt. */
  function close(owner: BrowserOwner, id: InteractionId): Promise<void> {
    if (shown.get(id)?.owner.id === owner.id) shown.delete(id)
    return guests.get(id)?.owner.id === owner.id ? retire(id) : Promise.resolve()
  }

  /** Ein Fenster endet: alle seine Gäste enden. */
  async function closeScope(owner: BrowserOwner): Promise<void> {
    for (const [id, view] of [...shown]) if (view.owner.id === owner.id) shown.delete(id)
    const own = [...guests].filter(([, guest]) => guest.owner.id === owner.id).map(([id]) => id)
    await Promise.all(own.map(retire))
  }

  const stopChanges = controller.onChange((interaction) => {
    const draft = drafts.get(interaction.id)
    if (draft && draft.version !== interaction.version) drafts.delete(interaction.id)
    const guest = guests.get(interaction.id)
    // Eine neue Fassung oder eine geschlossene Frage: Der bisherige Gast zeigt nichts Gültiges mehr.
    if (guest && (guest.version !== interaction.version || interaction.state === 'closed')) void retire(interaction.id)
    changed(interaction.owner.environmentId)
  })
  const hostEvents = host?.on((event) => {
    if (event.kind !== 'closed') return
    const id = instances.get(event.tabId)
    if (id && guests.get(id)?.instance === event.tabId) guests.delete(id)
    instances.delete(event.tabId)
  })

  return {
    items,
    itemsWithin,
    open,
    propose,
    send,
    place,
    close,
    closeScope,
    isGuest: (page: Pick<Page, 'id'>) => host?.isGuest(page) ?? false,
    onChange(listener: (environmentId: string) => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },
    dispose(): void {
      stopChanges()
      hostEvents?.dispose()
      for (const id of [...guests.keys()]) void retire(id)
    }
  }
}

export type InteractionFrame = ReturnType<typeof createInteractionFrame>
