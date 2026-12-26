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
import { answersTo } from '../frame/leave-answers'
import { leave, type GuardDecision } from '../frame/leaving'
import { useNavigationGuards } from '../stores/leave-guards'
import { usePluginRegisterStore } from '../stores/plugin-register'
import { useViewStore } from '../stores/view'
import { followOnce, useFollowers } from '../composables/use-followers'
import { usePluginStates } from '../composables/use-plugin-states'

/**
 * Die Felder, die beim Abschalten von `id` schließen (wie `closePages` in `./index.ts`), über das Register: auch die
 * einer Nutzer-Erweiterung (erweiterungen/24).
 */
function panesOfPlugin(
  view: Pick<ReturnType<typeof useViewStore>, 'panes'>,
  plugins: readonly Plugin[],
  id: string
): PaneId[] {
  return view.panes
    .filter(({ content }) => content?.kind === 'file' && paneKindOf(plugins, content.path)?.plugin === id)
    .map((pane) => pane.id)
}

/** Im Setup der Umgebung zu rufen (`pluginWindowCommands`). Hier, nicht unter `composables/`: Die Antwort an den Hauptprozess ist kein Lesen; die Anmeldung endet mit ihr. */
export function useAnswerPluginLeaving(): void {
  const view = useViewStore()
  const guards = useNavigationGuards()
  const register = usePluginRegisterStore()
  const { running } = usePluginStates()

  async function finish(plugin: string): Promise<boolean> {
    const { views } = guards
    // Nur mit einer Frage an eine Ansicht: Ein alter Wächter allein wartet auf keinen anderen Ablauf.
    const waits = views.ofPlugin(plugin).length > 0
    const allowed = await (waits ? views.queued((asking) => ask(plugin, asking)) : ask(plugin, () => undefined))
    if (!allowed) guards.stayed()
    return allowed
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
    const current = (): boolean => !revoked && running.value.has(plugin) === ran
    if (questions.length) api.app.focusWindow()

    const leavingPanes = (): PaneId[] => panesOfPlugin(view, shown, plugin)
    let answers: readonly GuardDecision[] = []
    let settled = (): boolean => true

    async function older(): Promise<readonly GuardDecision[] | undefined> {
      const leaving = leavingPanes()
      if (leaving.length && guards.hasUnsaved(leaving)) api.app.focusWindow()
      const decisions = leaving.length ? await guards.prepare(leaving, current, asking) : []
      if (!decisions) return undefined
      answers = decisions
      const answer = owned ? guards.confirmPage({ kind: 'grid' }) : undefined
      if (answer) {
        api.app.focusWindow()
        pageAsked = true
        if (!(await answer)) return undefined
      }
      const pageAnswer = { of: guards.pageUnsaved() }
      settled = () =>
        answersTo(decisions, guards.unsaved(leavingPanes())) &&
        (!owned || answersTo([pageAnswer], guards.pageUnsaved()))
      return decisions
    }

    const allowed = await leave({
      questions: () => views.ofPlugin(plugin),
      hold: { asking, revoke: () => void (revoked = true) },
      older,
      current,
      settled: () => settled(),
      act() {
        // Bis die Erweiterung ausgeht, kann der Nutzer weiterarbeiten; dann schließen ihre Felder nicht (`closePaneKindPanes`).
        guards.agreeOff(plugin, answers)
        if (pageAsked && view.page === page) went = view.navigate(views.stepAway(), { ask: false })
      },
      fail: views.fail
    })
    return allowed && ((await went) ?? true)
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
