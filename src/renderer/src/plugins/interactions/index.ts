/**
 * Renderer-Teil der Interaktionsseiten (agent-driven-interactions/04, als Erweiterung wie die Inbox): die Seite
 * „Entscheidungen“ (erst beim Öffnen geladen), der Store der Custom-Fragen, der dem Hauptprozess folgt, der
 * Knopf „Entscheidungen“ über dem Raster, „Gehe zu → Nächste Entscheidung“ (Ticket 07) und die Aktivierung unter
 * „Dieser Ordner“ der Einstellungen (Ticket 10). Geht die Erweiterung aus, schließt die offene Seite zum Raster,
 * der Store meldet sich ab, Knopf und Aktivierung sind weg.
 */
import { interactionsPlugin } from '../../../../shared/plugins/interactions'
import DecisionsButton from '../../components/interactions/DecisionsButton.vue'
import NativeInteractionBlock from '../../components/interactions/NativeInteractionBlock.vue'
import NativeInteractionList from '../../components/interactions/NativeInteractionList.vue'
import NativeInteractionRequest from '../../components/interactions/NativeInteractionRequest.vue'
import InteractionsFolderSetting from '../../components/interactions/InteractionsFolderSetting.vue'
import TerminalDecisionEntry from '../../components/interactions/TerminalDecisionEntry.vue'
import StudioOfferDialog from '../../components/interactions/StudioOfferDialog.vue'
import TicketDecisionsHint from '../../components/interactions/TicketDecisionsHint.vue'
import FeatureDecisionsHint from '../../components/interactions/FeatureDecisionsHint.vue'
import { useDecisionEntry } from '../../composables/use-decision-entry'
import { openTerminalLink } from '../../composables/use-terminal-decisions'
import { useInteractionsStore } from '../../stores/interactions'
import { useInteractionLinksStore } from '../../stores/interaction-links'
import { useInteractionPinsStore } from '../../stores/interaction-pins'
import { useInteractionLibraryStore } from '../../stores/interaction-library'
import { useStudioExchangeStore } from '../../stores/studio-exchange'
import { defineRendererPlugin } from '../define'

export const interactionsRenderer = defineRendererPlugin(interactionsPlugin, {
  pages: { decisions: { load: () => import('../../components/interactions/DecisionsView.vue') } },
  // „Gehe zu → Nächste Entscheidung“ (Ticket 07); dieselbe Fabrik hört im Bereich der Erweiterung auf neu
  // eintreffende Entscheidungen der aktiven Session (`useDecisionEntry`).
  commands: { 'next-decision': () => useDecisionEntry().next },
  // Die Custom-Fragen der Umgebung für die Übersicht und „Entscheidungen“, dazu ihre Verknüpfungen von Hand mit
  // Feature und Ticket (Ticket 19) die angehefteten Favoriten und Werkzeuge und die eigenen Vorlagen (Ticket 23).
  followers: () => [
    useInteractionsStore(),
    useInteractionLinksStore(),
    useInteractionPinsStore(),
    useInteractionLibraryStore()
  ],
  overviewButtons: [DecisionsButton],
  // Interaktionen im nativen Chat und „Interaktiv darstellen“ im Plus-Menü (native-agent-sessions/47).
  nativeChat: { block: NativeInteractionBlock, items: NativeInteractionList, composer: NativeInteractionRequest },
  // Ein, Aus oder wie für alle Ordner, in „Dieser Ordner“ der Einstellungen (Ticket 10).
  folderSettings: [InteractionsFolderSetting],
  // Die Entscheidungen an Ticket und Feature im Board (Ticket 19).
  ticketHints: [TicketDecisionsHint],
  featureHints: [FeatureDecisionsHint],
  // Verweise im Terminal und der Eintrag im Sessionkopf einer Terminal-Session (Ticket 34).
  terminalSession: { header: TerminalDecisionEntry, openLink: openTerminalLink },
  // Ein Studio-Stand zur Entscheidung (Ticket 20): Eintrag im Menü eines Prototyps und sein Dialog.
  studioOffer: { offer: (prototypeId) => useStudioExchangeStore().showOffer(prototypeId), dialog: StudioOfferDialog }
})
