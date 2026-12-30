/**
 * Vor dem Abschalten einer Kern-Erweiterung (erweiterungen/07, 08): Der Hauptprozess fragt jedes Fenster eines
 * Ordners, eines nach dem anderen (`app.pluginLeaving`). Hat es Felder mit Dateien ihrer Inhaltsarten, fragen sie
 * wie beim Schließen einer geänderten Datei (Speichern, Verwerfen, Abbrechen); mit Ungespeichertem kommt das Fenster
 * dafür nach vorn. Ebenso fragt eine offene Seite der Erweiterung über ihren Wächter (`guardPage`) und jede Ansicht mit
 * `leave`, auch in einem Tab dahinter (oberflaechen-architektur/23). Erst wenn alle geantwortet haben, wirkt eine
 * Antwort. Die Antwort sagt, ob sie aus darf; nach „Abbrechen“ bleibt sie an, in allen Fenstern.
 */
import { nameIn, type Plugin } from '../../../shared/plugins/define'
import { stoppingWith } from '../../../shared/plugins/order'
import { ownerOf, paneKindOf } from '../../../shared/plugins/registry'
import type { PaneId } from '../../../shared/pane'
import { api } from '../app/api'
import { prepareLeaving, type GuardDecision } from '../frame/leaving'
import { listenForSwitchOff, type SwitchQuestion } from '../frame/leaving-round'
import { useNavigationGuards } from '../stores/leave-guards'
import { usePluginRegisterStore } from '../stores/plugin-register'
import { useViewStore } from '../stores/view'
import { useViewTabsStore } from '../stores/view-tabs'
import { followOnce, useFollowers } from '../composables/use-followers'
import { createSwitchOffState, usePluginStates } from '../composables/use-plugin-states'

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

  const { shown, stoppingFor, watchReady } = createSwitchOffState(() =>
    register.plugins.filter(({ id }) => running.value.has(id))
  )

  /** Auch eine Nutzer-Erweiterung kann erst beim Laden ihres Bündels eine eigene Seite liefern. */
  function ownsPage(ending: readonly string[]): boolean {
    const page = view.page
    if (page === undefined) return false
    const owner =
      ownerOf(shown.value, 'pages', page)?.plugin ??
      shown.value.find((plugin) => plugin.origin === 'user' && page.startsWith(nameIn(plugin, '')))
    return !!owner && ending.includes(owner.id)
  }

  async function start(plugin: string, question: SwitchQuestion): Promise<boolean> {
    const { views } = guards
    // Nur mit einer Frage an eine Ansicht: Ein alter Wächter allein wartet auf keinen anderen Ablauf.
    const waits = stoppingWith(shown.value, plugin).some((id) => views.ofPlugin(id).length > 0)
    return waits
      ? views.queued((asking) => ask(plugin, question, asking), question.asking)
      : ask(plugin, question, () => undefined)
  }

  async function ask(plugin: string, question: SwitchQuestion, queued: () => void): Promise<boolean> {
    const { views } = guards
    const stopping = stoppingFor(plugin)
    const ending = stopping.value
    const questions = () => ending.flatMap((id) => views.ofPlugin(id))
    const panes = () => ending.flatMap((id) => panesOfPlugin(tabs, shown.value, id))
    const pending = () => guards.pendingDiscard(panes(), ownsPage(ending))
    const current = () =>
      question.current() &&
      ending.length === stopping.value.length &&
      ending.every((id, index) => stopping.value[index] === id) &&
      !pending()
    if (!current()) return false

    const page = view.page
    let pageAsked = questions().some(({ contents }) =>
      contents.some(({ held }) => !held.covered && held.pane === undefined && held.name === page)
    )
    let went: Promise<boolean> | undefined
    if (questions().length) api.app.focusWindow()
    const asking = () => {
      queued()
      question.asking()
    }

    async function older(): Promise<readonly GuardDecision[] | undefined> {
      const leaving = panes()
      if (leaving.length && guards.unsavedOff(leaving).length) api.app.focusWindow()
      const decisions = leaving.length ? await guards.prepareOff(leaving, current, asking, question.signal) : []
      if (!decisions || !current() || !ownsPage(ending)) return decisions
      const answer = guards.preparePageOff({ kind: 'grid' }, question.signal)
      if (!answer) return decisions
      api.app.focusWindow()
      asking()
      pageAsked = true
      const answers = await answer
      return answers && [...decisions, ...answers]
    }

    try {
      const plan = await prepareLeaving({
        questions,
        hold: { asking, revoke: question.revoke, signal: question.signal },
        older,
        current,
        unsaved: () => [...guards.unsavedOff(panes()), ...(ownsPage(ending) ? guards.pageUnsaved() : [])],
        act(answers) {
          for (const id of ending) guards.agreeOff(id, answers)
          if (pageAsked && view.page === page) {
            const step = views.stepAway((fields) => guards.unsavedOff(fields).length > 0)
            went = view.navigate(step, { ask: false })
          }
        },
        fail: views.fail
      })
      const completed = !!plan && (await question.decide(plan)) && ((await went) ?? true)
      if (!completed && !pending()) guards.stayed()
      return completed
    } catch (error) {
      if (!pending()) guards.stayed()
      throw error
    }
  }

  useFollowers([{ follow: followOnce(() => [listenForSwitchOff(start, watchReady)]) }])
}
