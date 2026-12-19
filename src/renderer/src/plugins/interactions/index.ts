/**
 * Renderer-Teil der Interaktionsseiten (agent-driven-interactions/04, als Erweiterung wie die Inbox): die Seite
 * „Entscheidungen“ (erst beim Öffnen geladen), der Store der Custom-Fragen, der dem Hauptprozess folgt, der
 * Knopf „Entscheidungen“ über dem Raster und „Gehe zu → Nächste Entscheidung“ (Ticket 07). Geht die Erweiterung aus, schließt die offene Seite zum Raster, der Store
 * meldet sich ab und der Knopf ist weg.
 */
import { interactionsPlugin } from '../../../../shared/plugins/interactions'
import DecisionsButton from '../../components/interactions/DecisionsButton.vue'
import NativeInteractionBlock from '../../components/interactions/NativeInteractionBlock.vue'
import NativeInteractionList from '../../components/interactions/NativeInteractionList.vue'
import NativeInteractionRequest from '../../components/interactions/NativeInteractionRequest.vue'
import { useDecisionEntry } from '../../composables/use-decision-entry'
import { useInteractionsStore } from '../../stores/interactions'
import { defineRendererPlugin } from '../define'

export const interactionsRenderer = defineRendererPlugin(interactionsPlugin, {
  pages: { decisions: { load: () => import('../../components/interactions/DecisionsView.vue') } },
  // „Gehe zu → Nächste Entscheidung“ (Ticket 07); dieselbe Fabrik hört im Bereich der Erweiterung auf neu
  // eintreffende Entscheidungen der aktiven Session (`useDecisionEntry`).
  commands: { 'next-decision': () => useDecisionEntry().next },
  // Die Custom-Fragen der Umgebung für die Übersicht und „Entscheidungen“.
  followers: () => [useInteractionsStore()],
  overviewButtons: [DecisionsButton],
  // Interaktionen im nativen Chat und „Interaktiv darstellen“ im Plus-Menü (native-agent-sessions/47).
  nativeChat: { block: NativeInteractionBlock, items: NativeInteractionList, composer: NativeInteractionRequest }
})
