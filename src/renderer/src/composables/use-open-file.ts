import type { LinkMode } from '../preview/document-link'
import { nextTick } from 'vue'
import type { PaneId } from '../../../shared/pane'
import type { Content } from '../frame/layout'
import { activePaneElement } from '../frame/pane-element'
import type { LineTarget } from '../preview/line-target'
import { useDrawerStore } from '../stores/drawer'
import { useExplorerStore } from '../stores/explorer'
import { useRecentItemsStore } from '../stores/recent-items'
import { useViewHistoryStore } from '../stores/view-history'
import { useViewStore } from '../stores/view'

/**
 * Eine Datei öffnen wie Cmd+P (Entscheidung 55/10), aus der Dateisuche und
 * aus einem Dateipfad im Terminal: die Datei in ihrem Feld oder daneben, mit
 * `target` an dieser Zeile (terminal/60), dazu im Baum; die Schublade geht zu
 * und die Tastatur in das Feld. Steht der Fokus dort schon (der Sprung setzt
 * ihn in den Editor), bleibt er. Mit `fromTerminal` ein Pfad aus der Ausgabe einer Session, im Terminal oder im
 * Gespräch einer nativen Session: Er kommt neben die Session, statt den losen Tab zu ersetzen
 * (`showFileFromTerminal`, Entscheidung 22).
 */
export function useOpenFile(
  how: { fromTerminal?: boolean } = {}
): (path: string, target?: LineTarget, slot?: PaneId, mode?: LinkMode) => Promise<void> {
  const mainView = useViewStore()
  const explorer = useExplorerStore()
  const drawer = useDrawerStore()
  const recent = useRecentItemsStore()
  return async (path, target, slot, mode) => {
    if (mode) {
      const withinDocument = mode !== 'background' && mainView.activeFile === path
      const pane = await placeLink(mainView, path, mode, slot)
      if (!pane) return
      if (target) mainView.queueJump(pane, path, { ...target, background: mode === 'background', withinDocument })
      if (mode === 'background') return
    } else if (slot !== undefined) {
      if (!(await mainView.fillPane(slot, { kind: 'file', path }))) return
      // `showFile` zählt schon von selbst (`use-recent-opens.ts`), das Feld der Wahl nicht.
      recent.note('file', path)
    } else await (how.fromTerminal ? mainView.showFileFromTerminal : mainView.showFile)(path, target)
    explorer.reveal(path)
    drawer.close()
    await nextTick()
    const pane = activePaneElement(mainView.activePane)
    if (pane?.contains(document.activeElement)) return
    activePaneElement(mainView.activePane, true)?.focus({ preventScroll: true })
  }
}

/**
 * Ein Ziel, das noch kein Feld hat, neben dem aktiven: Im losen Tab teilt es ihn, er wird Workspace-Tab, statt seinen
 * Inhalt zu ersetzen (app-rahmen/92); mit Mittelklick bleibt das aktive Feld aktiv.
 */
async function placeBeside(view: ReturnType<typeof useViewStore>, content: Content, mode: LinkMode): Promise<void> {
  const active = view.activePane
  const splits = !!view.layout && view.frontTab?.kind === 'loose'
  const beside = splits ? ({ type: 'split', content } as const) : ({ type: 'open', content } as const)
  if (mode === 'background' && active) {
    await view.navigate([
      { ...beside, edge: 'right' },
      { type: 'activate', pane: active }
    ])
  } else if (mode === 'beside' && splits) await view.navigate({ ...beside, edge: view.side() })
  else await view.open(content)
}

/** Gemeinsam planen, damit Verlauf und Rückfrage genau einen Wechsel sehen. */
async function placeLink(view: ReturnType<typeof useViewStore>, path: string, mode: LinkMode, source?: PaneId) {
  const existing = view.paneOfFile(path)
  if (existing) {
    if (mode !== 'background' && existing !== view.activePane) {
      useViewHistoryStore().jump()
      view.activate(existing)
    }
    return existing
  }
  const content = { kind: 'file' as const, path }
  if (mode === 'here' && source && !view.isPaneLocked(source)) {
    const shown = await view.navigate([
      { type: 'replace', pane: source, content },
      { type: 'activate', pane: source }
    ])
    return shown ? view.paneOfFile(path) : undefined
  }
  await placeBeside(view, { kind: 'file', path }, mode)
  return view.paneOfFile(path)
}
