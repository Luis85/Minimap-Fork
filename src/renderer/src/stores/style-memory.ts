import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { emptyMemory, type StyleMemory } from '../interactions/style-view'

/**
 * Was die Stilauswahl (agent-driven-interactions/47) nur in der Oberfläche merkt: den eigenen Entwurf je Richtung
 * und den gemerkten Stand zum Vergleich, je Frage und Fassung. Das übersteht einen Wechsel der Ansicht (Übersicht,
 * Karte im Chat), nicht aber einen Neustart; den gewählten Entwurf selbst hält der Hauptprozess.
 */
export const useStyleMemoryStore = defineStore('style-memory', () => {
  const memories = shallowRef<Record<string, StyleMemory>>({})

  const keyOf = (interactionId: string, version: number) => `${interactionId}:${version}`

  const memoryOf = (interactionId: string, version: number): StyleMemory =>
    memories.value[keyOf(interactionId, version)] ?? emptyMemory()

  function keep(interactionId: string, version: number, memory: StyleMemory): void {
    memories.value = { ...memories.value, [keyOf(interactionId, version)]: memory }
  }

  return { memories, memoryOf, keep }
})
