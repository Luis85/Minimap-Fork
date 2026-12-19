import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Content } from '../frame/layout'
import { pageOf } from '../frame/pages'
import type { View } from '../frame/view-history'
import { entryOf, pageContext, type PageContext, type PageSource } from '../sessions/page-context'
import { titleOf } from '../sessions/status'
import { useEnvironmentStore } from './environment'
import { useSessionsStore } from './sessions'
import { useShellsStore } from './shells'
import { useViewStore } from './view'

type ContentKind = Content['kind']
type ContentSources = { [K in ContentKind]: (content: Extract<Content, { kind: K }>) => PageSource }

/**
 * Was der Nutzer im Hauptbereich sieht, für den Composer der rechten Seitenleiste: die Seite
 * und ihr Inhalt aus der Ansicht, im Feld der aktive Inhalt mit Titel oder Pfad.
 */
export const usePageContextStore = defineStore('pageContext', () => {
  const view = useViewStore()
  const sessions = useSessionsStore()
  const shells = useShellsStore()
  const environment = useEnvironmentStore()
  /** Ob der Composer die Seite mitsendet; der Nutzer kann es je Fenster abschalten. */
  const included = ref(true)

  const file = (path: string): PageSource => ({
    kind: 'file',
    subject: path,
    file: entryOf(path, environment.environment?.path)
  })
  const contents: ContentSources = {
    file: ({ path }) => file(path),
    ticketCopy: ({ path }) => ({ kind: 'file', subject: path }),
    worktreeFile: ({ path }) => ({ kind: 'file', subject: path }),
    session: ({ id }) => ({
      kind: 'session',
      subject: titleOf(sessions.sessions?.find((item) => item.id === id))
    }),
    shell: ({ shell }) => ({ kind: 'shell', subject: shells.titleOf(shell) }),
    workflowRun: ({ title }) => ({ kind: 'run', subject: title }),
    gitDiff: ({ target }) => ({ kind: 'diff', subject: target.path, file: entryOf(target.path, undefined) }),
    worktreeDiff: ({ target }) => ({ kind: 'diff', subject: target.path }),
    gitRemoteBranches: () => ({ kind: 'page' })
  }
  function contentSource(content: Content | undefined): PageSource {
    if (!content) return { kind: 'grid' }
    return (contents[content.kind] as (item: Content) => PageSource)(content)
  }

  function viewSource(current: View): PageSource {
    if (current.kind === 'open' || current.kind === 'detail') return contentSource(view.contentOf(view.activePane))
    if (current.kind === 'board') return { kind: 'board', subject: current.feature }
    if (current.kind === 'features') return { kind: 'features', subject: current.epic }
    if (current.kind === 'review' || current.kind === 'worktree')
      return { kind: current.kind, subject: current.path ?? undefined }
    if (current.kind === 'grid' || current.kind === 'workflows') return { kind: current.kind }
    return { kind: 'page', subject: pageOf(current) }
  }

  const context = computed<PageContext>(() => pageContext(viewSource(view.view)))

  return { context, included }
})
