/**
 * Vor dem Abschalten einer Kern-Erweiterung (erweiterungen/07, 08): Der Hauptprozess fragt jedes Fenster eines
 * Ordners, eines nach dem anderen (`app.pluginLeaving`). Hat es Felder mit Dateien ihrer Inhaltsarten, fragen sie
 * wie beim Schließen einer geänderten Datei (Speichern, Verwerfen, Abbrechen); mit Ungespeichertem kommt das Fenster
 * dafür nach vorn. Ebenso fragt eine offene Seite der Erweiterung über ihren Wächter (`guardPage`) und jede Ansicht mit
 * `leave`, auch in einem Tab dahinter (oberflaechen-architektur/23). Erst wenn alle geantwortet haben, wirkt eine
 * Antwort. Die Antwort sagt, ob sie aus darf; nach „Abbrechen“ bleibt sie an, in allen Fenstern.
 */
import type { Plugin } from '../../../shared/plugins/define'
import { ownerOf, paneKindOf } from '../../../shared/plugins/registry'
import type { PaneId } from '../../../shared/pane'
import { api } from '../app/api'
import { leave, type GuardDecision } from '../frame/leaving'
import { askPage } from '../frame/leaving-plan'
import { useNavigationGuards } from '../stores/leave-guards'
import { usePluginRegisterStore } from '../stores/plugin-register'
import { useViewStore } from '../stores/view'
import { useViewTabsStore } from '../stores/view-tabs'
import { followOnce, useFollowers } from '../composables/use-followers'
import { usePluginStates } from '../composables/use-plugin-states'

/**
 * Die Felder, die beim Abschalten von `id` schließen (wie `closePages` in `./index.ts`), über das Register: auch die
 * einer Nutzer-Erweiterung (erweiterungen/24).
 */
function panesOfPlugin(
  tabs: Pick<ReturnType<typeof useViewTabsStore>, 'tabPanes'>,
  plugins: readonly Plugin[],
  id: string
): PaneId[] {
  return tabs.tabPanes
    .filter(({ content }) => content?.kind === 'file' && paneKindOf(plugins, content.path)?.plugin === id)
    .map((pane) => pane.id)
}

/** Im Setup der Umgebung zu rufen (`pluginWindowCommands`). Hier, nicht unter `composables/`: Die Antwort an den Hauptprozess ist kein Lesen; die Anmeldung endet mit ihr. */
export function useAnswerPluginLeaving(): void {
  const view = useViewStore()
  const tabs = useViewTabsStore()
  const guards = useNavigationGuards()
  const register = usePluginRegisterStore()
  const { running } = usePluginStates()

  async function finish(plugin: string): Promise<boolean> {
    const { views } = guards
    // Nur mit einer Frage an eine Ansicht: Ein alter Wächter allein wartet auf keinen anderen Ablauf.
    const waits = views.ofPlugin(plugin).length > 0
    return waits ? views.queued((asking) => ask(plugin, asking)) : ask(plugin, () => undefined)
  }

  /** Fragt alles, was die Erweiterung hier hält, und geht dann schon von ihrer Seite, solange der Haupt-Teil noch
   * schreibt; `closePages` fragte danach zu spät. */
  async function ask(plugin: string, asking: () => void): Promise<boolean> {
    const { views } = guards
    // In einem Fenster mit einem anderen Ordner fehlt die Erweiterung vielleicht; dort steht dem Abschalten nichts entgegen.
    const ran = running.value.has(plugin)
    const shown = register.plugins.filter(({ id }) => running.value.has(id))
    const page = view.page
    const owned = page !== undefined && ownerOf(shown, 'pages', page)?.plugin.id === plugin
    const questions = views.ofPlugin(plugin)
    /** Die Seite wurde gefragt; ohne Frage geht erst `closePages` von ihr weg. */
    let pageAsked = questions.some(({ contents }) =>
      contents.some(({ held }) => !held.covered && held.pane === undefined && held.name === page)
    )
    let revoked = false
    let went: Promise<boolean> | undefined
    if (questions.length) api.app.focusWindow()

    const leavingPanes = (): PaneId[] => panesOfPlugin(tabs, shown, plugin)
    const pageUnsaved = () => (owned ? guards.pageUnsaved() : [])
    const current = (): boolean =>
      !revoked && running.value.has(plugin) === ran && !guards.pendingDiscard(leavingPanes(), owned)
    if (!current()) return false

    async function older(): Promise<readonly GuardDecision[] | undefined> {
      const leaving = leavingPanes()
      if (leaving.length && guards.hasUnsaved(leaving)) api.app.focusWindow()
      const decisions = leaving.length ? await guards.prepare(leaving, current, asking) : []
      if (!decisions || !owned) return decisions
      const answer = askPage(guards, { kind: 'grid' })
      if (answer.pending) {
        api.app.focusWindow()
        pageAsked = true
        if (!(await answer.pending)) return undefined
      }
      return [...decisions, answer.page]
    }

    const allowed = await leave({
      questions: () => views.ofPlugin(plugin),
      hold: { asking, revoke: () => void (revoked = true) },
      older,
      current,
      unsaved: () => [...guards.unsaved(leavingPanes()), ...pageUnsaved()],
      act(answers) {
        // Bis die Erweiterung ausgeht, kann der Nutzer weiterarbeiten; dann schließen ihre Felder nicht (`closePaneKindPanes`).
        guards.agreeOff(plugin, answers)
        if (pageAsked && view.page === page) went = view.navigate(views.stepAway(), { ask: false })
      },
      fail: views.fail
    })
    const completed = allowed && ((await went) ?? true)
    if (!completed && !guards.pendingDiscard(leavingPanes(), owned)) guards.stayed()
    return completed
  }

  useFollowers([
    {
      follow: followOnce(() => [
        api.app.onPluginLeaving(({ requestId, plugin }) => {
          void finish(plugin)
            .catch(() => false)
            .then((allowed) => api.app.answerPluginLeaving({ requestId, allowed }))
        })
      ])
    }
  ])
}
