/**
 * Das Register der Erweiterungen im Fenster (erweiterungen/25, Q1, Q11): Kern- und Nutzer-Erweiterungen in einer
 * Liste (`registerPlugins`), mit einem Schalter für beide. Der Zustand jeder Erweiterung (läuft, aus, braucht X)
 * kommt aus derselben Folge `switchedOrder` über `pluginSwitches` mit der Vorgabe aus den Daten (`switchedOff`); was
 * im Hauptprozess beim Start fehlschlug (Store `plugin-failures`), zählt wie aus. Eine Nutzer-Erweiterung mit einem
 * Namen, der schon im Register steht, steht in `failed` (`name-conflict`), die übrigen laufen.
 *
 * Die Nutzer-Erweiterungen meldet der Store `user-extensions` als Quelle an (`connectUsers`): nur die bereiten, als
 * `Plugin` aus dem Manifest (`manifestToPlugin`). Dieser Store importiert ihn nicht, sonst gäbe es einen Kreis (der
 * Store `user-extensions` liest hier, welche laufen). Ebenso gibt der Store `plugin-slots` die Ansichten der
 * Renderer-Teile (`connectViews`, oberflaechen-architektur/21): Eine Erweiterung, deren Ansichten sich mit früheren
 * stoßen, zählt wie fehlgeschlagen (`viewFailures`). Das gilt nur im Fenster: Der Hauptprozess erfährt davon nichts,
 * ihre Routen und Operationen laufen dort weiter. Im Kern hält ein Test solche Stöße aus der ausgelieferten Liste
 * fern; bevor Nutzer-Erweiterungen Ansichten bringen, muss der Hauptprozess es wissen. Die Schnittstelle für Aufrufer bleibt `usePluginStates`.
 */
import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import { corePlugins } from '../../../shared/plugins'
import type { Plugin } from '../../../shared/plugins/define'
import { switchedOff, switchedOrder } from '../../../shared/plugins/order'
import { registerPlugins } from '../../../shared/plugins/register'
import { ribbonAreasOf } from '../../../shared/plugins/registry'
import { settingChange } from '../../../shared/settings'
import type { PluginPart } from '../frame/plugin-slots'
import { registerViews } from '../frame/view-register'
import { usePluginFailuresStore } from './plugin-failures'
import { useSettingsStore } from './settings'

export const usePluginRegisterStore = defineStore('plugin-register', () => {
  const settings = useSettingsStore()
  const coreFailures = usePluginFailuresStore()
  const users = shallowRef<() => readonly Plugin[]>(() => [])
  const register = computed(() => registerPlugins(corePlugins, users.value()))
  const viewParts = shallowRef<() => readonly PluginPart[]>(() => [])
  /** Was läuft, liest erst `typeOf` (Ansichten mit `files`): `order` hängt selbst an diesem Register. */
  const runs = (id: string): boolean => order.value.start.includes(id)
  const views = computed(() => registerViews(viewParts.value(), runs))
  /** Ohne die `id`, unter der schon eine eingetragene läuft: Die zweite reißt sie nicht mit, wie bei `registerPlugins`. */
  const viewFailures = computed(() => new Map([...views.value.failed].filter(([id]) => !views.value.entered.has(id))))
  const order = computed(() => {
    const off = switchedOff(register.value.plugins, settings.values.pluginSwitches)
    // Fehlschläge getrennt: Eine feste Erweiterung (architecture/130) ist nie aus, fehlgeschlagen aber doch.
    return switchedOrder(register.value.plugins, off, [...coreFailures.failures.keys(), ...viewFailures.value.keys()])
  })
  return {
    /** Kern und eingetragene Nutzer-Erweiterungen. */
    plugins: computed(() => register.value.plugins),
    /** Nutzer-Erweiterungen, die nicht eingetragen sind, mit Grund (`name-conflict`, `invalid-manifest`). */
    failed: computed(() => register.value.failed),
    /** Das Ansichtsregister: Typ-ID → Ansicht, gemerkter Name und Angaben → Typ. */
    views: computed(() => views.value),
    /** Die Erweiterungen, die an ihren Ansichten scheiterten und darum nicht laufen, mit Grund. */
    viewFailures: computed(() => viewFailures.value),
    /** Je eingetragener Erweiterung ihr Zustand. */
    states: computed(() => order.value.states),
    /**
     * Die Ribbon-Bereiche der eingetragenen Nutzer-Erweiterungen (erweiterungen/29), auch abgeschalteter: So behält
     * ein Bereich seinen Platz wie beim Kern; ob er steht, sagt `areaRuns` mit `running`.
     */
    userAreas: computed(() => ribbonAreasOf(register.value.plugins.filter(({ origin }) => origin === 'user'))),
    /** Die Erweiterungen, die laufen, aus Kern und Nutzern. */
    running: computed<ReadonlySet<string>>(() => new Set(order.value.start)),
    /** Meldet die Quelle der Nutzer-Erweiterungen an; gelesen wird sie reaktiv. */
    connectUsers(read: () => readonly Plugin[]): void {
      users.value = read
    },
    /** Meldet die Quelle der Ansichten an, nur die Teile des Kerns; gelesen wird sie reaktiv. */
    connectViews(read: () => readonly PluginPart[]): void {
      viewParts.value = read
    },
    /**
     * Schaltet eine Erweiterung an oder aus, ohne Neustart: Kern wie Nutzer über `pluginSwitches`. Schreibt immer
     * ausdrücklich `'on'` oder `'off'`; ohne Eintrag gälte wieder die Vorgabe (erweiterungen/37).
     */
    setEnabled(id: string, on: boolean, round?: number): void {
      // Eine feste hat keinen Schalter (architecture/130).
      if (register.value.plugins.some((plugin) => plugin.id === id && plugin.switch === 'fixed')) return
      const state = round === undefined && on ? 'on' : 'off'
      const choice = settingChange('pluginSwitches', { ...settings.values.pluginSwitches, [id]: state })
      if (choice?.key !== 'pluginSwitches' || !Object.hasOwn(choice.value, id)) {
        // Ist die Liste inzwischen voll, löst die leere Wahl mit Nummer die Runde als Abbruch auf.
        if (round !== undefined) settings.set('pluginSwitches', {}, { round })
        return
      }
      if (round === undefined) return settings.set('pluginSwitches', { [id]: state })
      // Für die Freigabe prüft der Hauptprozess den ganzen Stand. Nur er kann das Ein an die Annahme binden.
      settings.set('pluginSwitches', choice.value, on ? { round, retry: true } : { round })
    }
  }
})
