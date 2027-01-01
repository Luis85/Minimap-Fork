/**
 * Welche Dateien dieses Fenster gerade nennt oder zeigt (agenten-zugriff/65): Der Hauptprozess fragt vor und nach einer
 * Aufnahme für einen Agenten, denn ein Bild gibt es nicht, wenn etwas aus Minimaps Datenordner darin ist. Das
 * entscheidet er; das Fenster nennt nur Pfade: Tabs und Felder, den Baum des Explorers, Features und Tickets des Boards. Eine
 * andere Fläche, die Dateien nennen kann (Suche, Dialoge, Git, übrige Seiten), nennt es als `other`.
 *
 * Zwischen den beiden Fragen sammelt es, was dazukommt: Auch was nur kurz zu sehen war, kann im Bild sein.
 * Bei einer privaten Fläche entwertet es jede laufende Aufnahme und nennt keine Pfade.
 */
import { defineStore } from 'pinia'
import { computed, shallowReactive, watch } from 'vue'
import { MAX_SHOWN_FILES, type ShownFiles, type ShownFilesAnswer } from '../../../shared/agent-api/view'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import type { Content } from '../frame/layout'
import { contentsOf, type View } from '../frame/view-history'
import { useShownSurfacesStore } from '../composables/use-shown-surface'
import { useNoticesStore } from './notices'
import { useDocumentFocusStore } from './document-focus'
import { shownPopovers } from './shown-popovers'
import { useSessionsStore } from './sessions'
import type { Session } from '../../../shared/session'
import { useDialogsStore } from './dialogs'
import { useDrawerStore } from './drawer'
import { useEnvironmentStore } from './environment'
import { useExplorerStore } from './explorer'
import { useOverlaysStore } from './overlays'
import { useSidebarStore } from './sidebar'
import { useViewStore } from './view'
import { useViewTabsStore } from './view-tabs'
import { useWorkflowStateStore } from './workflow-state'

/** Seiten, die keine Dateien nennen, oder deren Dateien unten stehen. */
const COUNTED_AREAS: readonly string[] = ['explorer', 'features']
const COUNTED: readonly View['kind'][] = ['open', 'grid', 'starting', 'costs', 'board', 'features']
/** So lange sammelt das Fenster höchstens weiter, wenn die zweite Frage ausbleibt. */
const KEEP_MS = 30_000
/** So lange wartet es auf das nächste Bild; ein verdecktes Fenster zeichnet keines. */
const PAINT_MS = 200

const INVALID: ShownFilesAnswer = { entries: [], other: true, environment: null }
function together(a: ShownFiles, b: ShownFiles, required: readonly string[]): ShownFiles {
  const roots =
    a.companionRoots === null || b.companionRoots === null
      ? null
      : [...(a.companionRoots ?? []), ...(b.companionRoots ?? [])]
  return bounded([...a.entries, ...b.entries], a.other || b.other, roots, required)
}

function bounded(
  paths: readonly string[],
  other: boolean,
  roots: (string | undefined)[] | null,
  required: readonly string[]
): ShownFiles {
  const entries = [...new Set(paths)]
  const files = { entries: entries.slice(0, MAX_SHOWN_FILES), other: other || entries.length > MAX_SHOWN_FILES }
  // Externe Anhänge haben keinen gemeinsamen Arbeitsordner. Bereits gesammelte Einträge kommen
  // zuerst. Passt ein neuer Anhang nicht mehr hinein, genügen die bekannten Wurzeln nicht.
  if (entries.length > MAX_SHOWN_FILES && required.length) {
    const kept = new Set(files.entries)
    if (required.some((path) => !kept.has(path))) return { ...files, companionRoots: null }
  }
  if (roots?.length === 0) return files
  const known = roots?.every((root): root is string => root !== undefined) ? [...new Set(roots)] : null
  return {
    ...files,
    other: true,
    companionRoots: known && known.length <= MAX_SHOWN_FILES ? known : null
  }
}

/** Die Pfade eines Inhalts; ein Diff nennt auch den Namen davor, einer aus einem Worktree auch den Ort dort. */
function filesOf(content: Content, sessions: readonly Session[] | undefined): string[] | undefined {
  switch (content.kind) {
    case 'file':
    case 'ticketCopy':
    case 'worktreeFile':
      return [content.path]
    case 'gitDiff': {
      const { path, from } = content.target
      return from ? [path, from] : [path]
    }
    case 'worktreeDiff': {
      const { path, worktree } = content.target
      return worktree ? [path, `${worktree}/${path}`] : [path]
    }
    case 'session': {
      // Bei bestehenden Terminal-Sessions fehlt die Art. Ein unbekanntes Feld bleibt geschützt.
      const current = sessions?.find((session) => session.id === content.id)
      return current && (current.kind === 'terminal' || current.kind === undefined) ? [] : undefined
    }
    case 'shell':
      return []
    case 'workflowRun':
    case 'gitRemoteBranches':
      return undefined
    default:
      content satisfies never
      return undefined
  }
}

/** Bis das Fenster zeigt, was die Stores sagen: zwei Bilder, höchstens `PAINT_MS`. */
const painted = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, PAINT_MS)
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  })

export const useShownFilesStore = defineStore('shownFiles', () => {
  const view = useViewStore()
  const sessions = useSessionsStore()
  const viewTabs = useViewTabsStore()
  const explorer = useExplorerStore()
  const environment = useEnvironmentStore()
  const sidebar = useSidebarStore()
  const drawer = useDrawerStore()
  const overlays = useOverlaysStore()
  const notices = useNoticesStore()
  const focus = useDocumentFocusStore()
  const popovers = shownPopovers()
  const dialogs = useDialogsStore()
  const { surfaces, privateSurfaces } = useShownSurfacesStore()
  // Der Dialog sperrt schon beim Nachladen, seine Komponente auch während des Abbaus.
  const privateShown = computed(() => dialogs.open?.kind === 'feedback' || privateSurfaces.size > 0)
  const board = useWorkflowStateStore()

  /** Der Bereich, den die Seitenleiste gerade zeigt. */
  const area = computed(() =>
    !focus.active && (drawer.narrow ? drawer.visible : !sidebar.collapsed)
      ? view.page === 'settings'
        ? 'settings'
        : sidebar.areaOf(environment.environment?.path ?? '')
      : undefined
  )
  // Die Seitenleiste nennt Features und Tickets zur Prüfung auch neben einer anderen Seite.
  const boardShown = computed(
    () => area.value === 'features' || ['board', 'features', 'review'].includes(view.view.kind)
  )
  /** Der Release-Plan im Backlog nennt Dateien, die hier nicht aufgezählt sind. */
  const releases = computed(() => view.view.kind === 'features' && view.view.releases !== undefined)

  // Je Feld eine Anmeldung. Eine Begleitfläche übernimmt anders als ein Dialog keine Fenstertasten.
  const companions = shallowReactive(new Map<symbol, { root: string | undefined; paths: string[] }>())
  function showCompanion(root: string | undefined, paths: string[] = []) {
    const id = Symbol()
    companions.set(id, { root, paths })
    return () => {
      companions.delete(id)
    }
  }

  const surfacePaths = () => [...surfaces.values()].flatMap((surface) => surface.paths ?? [])
  const shown = computed<ShownFiles>(() => {
    const contents = viewTabs.tabs.list.flatMap((tab) =>
      contentsOf(tab.view).map((content) => filesOf(content, sessions.sessions))
    )
    const tabs = contents.flatMap((paths) => paths ?? [])
    const extra = surfacePaths()
    const rows = area.value === 'explorer' ? explorer.rows.map(({ path }) => path) : []
    // Ein Feature hat einen Namen, auch wenn es kein Ticket hat.
    const backlog = boardShown.value ? [...board.features, ...board.tickets].map(({ path }) => path) : []
    const covered = overlays.covered || notices.items.length > 0 || notices.stackShown || popovers.visible.value
    const side = drawer.rightExpanded || (area.value !== undefined && !COUNTED_AREAS.includes(area.value))
    const panels = [...companions.values(), ...Array.from(surfaces.values()).filter((surface) => 'root' in surface)]
    return bounded(
      [...tabs, ...extra, ...rows, ...backlog, ...Array.from(companions.values()).flatMap((panel) => panel.paths)],
      covered ||
        side ||
        contents.includes(undefined) ||
        surfaces.size > 0 ||
        releases.value ||
        !COUNTED.includes(view.view.kind),
      panels.map((panel) => panel.root),
      extra
    )
  })

  /** Je Aufnahme, was seit ihrer ersten Frage zu sehen war. */
  const captures = shallowReactive(new Map<number, { seen: ShownFiles }>())
  // Ohne Aufnahme darf das Einblenden jeder Chatzeile nicht den ganzen Verlauf erneut lesen.
  // Nur die Menge der Aufnahmen ist reaktiv, nicht das Fortschreiben der gesammelten Pfade.
  watch(
    () => (captures.size ? shown.value : undefined),
    (now) => {
      if (!now) return
      const required = surfacePaths()
      for (const capture of captures.values()) capture.seen = together(capture.seen, now, required)
    },
    { flush: 'sync' }
  )

  // Auch ein kurzer Wechsel zurück ist ein Wechsel. Die erste und die zweite
  // Frage allein würden in diesem Fall denselben Pfad melden.
  const environmentPath = () => environment.environment?.path ?? null
  watch([environmentPath, privateShown], () => captures.clear(), { flush: 'sync' })

  async function answer({ capture, last }: { capture: number; last: boolean }): Promise<ShownFilesAnswer> {
    if (privateShown.value) return INVALID
    popovers.refresh()
    if (last) {
      const seen = captures.get(capture)?.seen
      captures.delete(capture)
      return seen ? { ...together(seen, shown.value, surfacePaths()), environment: environmentPath() } : INVALID
    }
    // Was der Stand vor dem nächsten Bild war, steht vielleicht noch im Fenster.
    captures.set(capture, { seen: shown.value })
    setTimeout(() => captures.delete(capture), KEEP_MS)
    await painted()
    const seen = captures.get(capture)?.seen
    return seen ? { ...seen, environment: environmentPath() } : INVALID
  }

  const follow = followOnce(() => [
    popovers.follow(),
    api.view.onAskShownFiles(({ requestId, ...question }) => {
      void answer(question).then((files) => api.view.shownFiles({ requestId, shown: files }))
    })
  ])

  return { shown, follow, showCompanion }
})
