/**
 * Der Schalter der Liste in der Oberfläche (erweiterungen/07, Q11): Welche Erweiterung aus ist, steht in der
 * Einstellung `pluginSwitches` mit der Vorgabe aus den Daten (`switchedOff`, für alle Fenster, über einen Neustart);
 * daraus der Zustand jeder Erweiterung (`switchedOrder`: läuft, aus, braucht X). Der Hauptprozess liest dieselbe Einstellung (`switchMainPlugins`). Was
 * dort beim Start fehlschlug (Store `plugin-failures`), zählt wie aus: Wer es nutzt, braucht es.
 *
 * Eine dünne Fassade über dem Register (Store `plugin-register`, erweiterungen/25): Kern- und Nutzer-Erweiterungen
 * stehen dort in einer Liste und folgen demselben Schalter.
 */
import { computed, watch, type ComputedRef } from 'vue'
import type { Plugin } from '../../../shared/plugins/define'
import { stoppingWith, type PluginState } from '../../../shared/plugins/order'
import type { FailureReason } from '../../../shared/plugins/failure'
import { usePluginFailuresStore } from '../stores/plugin-failures'
import { usePluginRegisterStore } from '../stores/plugin-register'

/** Jede Rückfrage verfolgt ab ihrem Beginn, welche laufenden Erweiterungen gemeinsam enden. */
export function createSwitchOffState(readShown: () => readonly Plugin[]) {
  const shown = computed(readShown)
  return {
    shown,
    stoppingFor: (id: string) => computed(() => stoppingWith(shown.value, id)),
    // Auch ein nur kurz ungültiges Ja bleibt widerrufen.
    watchReady: (ready: () => boolean, changed: (valid: boolean) => void) => watch(ready, changed, { flush: 'sync' })
  }
}

interface PluginStates {
  /** Je Erweiterung im Register ihr Zustand. */
  states: ComputedRef<ReadonlyMap<string, PluginState>>
  /**
   * Erweiterungen, deren Start fehlschlug, mit Grund: im Hauptprozess, oder im Fenster an ihren Ansichten
   * (oberflaechen-architektur/21).
   */
  failures: ComputedRef<ReadonlyMap<string, FailureReason>>
  /** Die Erweiterungen, die laufen. */
  running: ComputedRef<ReadonlySet<string>>
  /** Schaltet eine Erweiterung an oder aus. „Ein“ mit Runde versucht nach dem bestätigten Aus den Start erneut. */
  setEnabled(id: string, on: boolean, round?: number): void
}

export function usePluginStates(): PluginStates {
  const register = usePluginRegisterStore()
  const failed = usePluginFailuresStore()
  return {
    states: computed(() => register.states),
    failures: computed(() => new Map([...register.viewFailures, ...failed.failures])),
    running: computed(() => register.running),
    setEnabled: (id, on, round) => register.setEnabled(id, on, round)
  }
}
