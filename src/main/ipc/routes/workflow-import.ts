/**
 * „Anforderungen importieren“ (workflow-board/60): Quelle wählen, Übersicht, Vorschau und Import für ein Fenster. Die
 * Route öffnet den Dialog und bildet das Token des Fensters auf den Pfad der Quelle ab; lesen, halten und schreiben tut
 * der Dienst der Umgebung (`ports/requirements-import.ts`, workflow-board/76).
 */
import { randomUUID } from 'node:crypto'
import { basename } from 'node:path'
import {
  IMPORT_CHOOSE_REASONS,
  IMPORT_PLAN_REASONS,
  IMPORT_RUN_REASONS,
  IMPORT_SURVEY_REASONS,
  workflowImport
} from '../../../shared/contract/workflow-import'
import type { Refused } from '../../../shared/file-problem'
import { disposeAll } from '../../lifecycle'
import { WindowPart, type ScopeOf } from '../../page/connection-scope'
import { publish } from '../../page/publish'
import type { WindowConnection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import type { DialogHost } from '../../ports/host-dialog'
import type { AppRouter } from '../sender'
import { windowServices, type EnvironmentOfWindow, type WindowServiceParts } from './agent-operations'
import type { WorkflowParts } from './workflow'

/** Was die Routen des Imports brauchen; der Rest wie beim Board. */
interface WorkflowImportParts extends Pick<WorkflowParts, 'board' | 'log'>, WindowServiceParts {
  system: { dialog: Pick<DialogHost, 'chooseFolder'> }
  scopes: { scopeOf: ScopeOf }
}

/** Die gewählte Quelle eines Fensters; ihr Pfad bleibt im Hauptprozess. */
interface Selection {
  token: string
  opened: EnvironmentOfWindow
  source: string
}

/** Ein Fenster als Halter seiner Quelle. Endet es, gibt es sie frei. */
class ImportWindow implements Disposable {
  readonly holder = randomUUID()
  current: Selection | undefined
  /** Wo der Dienst etwas für dieses Fenster halten kann, sonst nichts mehr. */
  private readonly places = new Set<EnvironmentOfWindow>()

  opening(environment: EnvironmentOfWindow): void {
    this.places.add(environment)
  }

  /** Gibt alles frei, außer in der Umgebung von `kept`. */
  release(kept?: Selection): void {
    this.current = kept
    if (kept) this.places.add(kept.opened)
    for (const place of [...this.places]) {
      if (place === kept?.opened) continue
      this.places.delete(place)
      if (place.environment === kept?.opened.environment) continue
      void place.use('requirementsImport', async (imports) => imports.release(this.holder))
    }
  }

  dispose(): void {
    this.release()
  }
}

const unknown = { reason: 'unknown-token' } as const

const isRefused = <A extends object>(answer: A): answer is Extract<A, Refused<string>> => 'reason' in answer

/** Die Antwort des Dienstes mit den Gründen des Vertrags; was er hier nicht nennt, heißt `failed`. */
function told<A extends object, R extends string>(
  answer: A,
  reasons: readonly R[]
): Exclude<A, Refused<string>> | Refused<R | 'failed'> {
  if (!isRefused(answer)) return answer as Exclude<A, Refused<string>>
  return { reason: reasons.find((reason) => reason === answer.reason) ?? 'failed' }
}

export function routeWorkflowImport(router: AppRouter, parts: WorkflowImportParts): Disposable {
  const { scopeOf } = parts.scopes
  const servicesOf = windowServices(parts)
  const windows = new WindowPart<ImportWindow>()
  /** Die Wahl des Fensters zum Token, solange es noch denselben Ordner zeigt. */
  function selected(sender: WindowConnection, token: string) {
    const window = windows.find(scopeOf(sender))
    const current = window?.current
    const shown = servicesOf(sender)
    if (!window || current?.token !== token || 'reason' in shown) return undefined
    if (current.opened.environment !== shown.environment) return undefined
    return { opened: current.opened, ref: { holder: window.holder, source: current.source } }
  }
  const area = router.area(workflowImport, {
    choose: async (_input, sender) => {
      const opened = servicesOf(sender)
      if ('reason' in opened) return opened
      const source = await parts.system.dialog.chooseFolder(sender)
      if (source === null) return { reason: 'cancelled' as const }
      const scope = scopeOf(sender)
      const window = windows.of(scope, () => new ImportWindow())
      window.opening(opened)
      const answer = told(
        await opened.use('requirementsImport', (imports) => imports.open({ holder: window.holder, source })),
        IMPORT_CHOOSE_REASONS
      )
      // Das Fenster schloss oder lud neu, während der Dienst las: Niemand gäbe die Quelle später frei.
      if (windows.find(scope) !== window) window.release()
      if ('reason' in answer) return answer
      const selection: Selection = { token: randomUUID(), opened, source }
      if (windows.find(scope) === window) window.release(selection)
      const { read, survey, mapping } = answer
      return {
        ...{ token: selection.token, name: basename(source) },
        ...{ files: read.files.length, skipped: read.skipped, survey, mapping }
      }
    },
    survey: async ({ token, fields }, sender) => {
      const selection = selected(sender, token)
      if (!selection) return unknown
      const { opened, ref } = selection
      return told(
        await opened.use('requirementsImport', (imports) => imports.survey(ref, fields)),
        IMPORT_SURVEY_REASONS
      )
    },
    preview: async ({ token, mapping }, sender) => {
      const selection = selected(sender, token)
      if (!selection) return unknown
      const { opened, ref } = selection
      return told(
        await opened.use('requirementsImport', (imports) => imports.preview(ref, mapping)),
        IMPORT_PLAN_REASONS
      )
    },
    release: ({ token }, sender) => {
      const window = windows.find(scopeOf(sender))
      if (window?.current?.token === token) window.release()
    },
    run: async ({ token, mapping }, sender) => {
      const selection = selected(sender, token)
      if (!selection) return unknown
      const { opened, ref } = selection
      const ran = await opened.use('requirementsImport', async (imports) => {
        // Nur der eigene Lauf: Ein anderer in derselben Umgebung gehört zu einem anderen Token.
        const watching = imports.watch(({ holder, done, total }) => {
          if (holder === ref.holder) publish(sender, workflowImport.progress, { token, done, total })
        })
        try {
          return await imports.run(ref, mapping)
        } finally {
          watching.dispose()
        }
      })
      const answer = told(ran, IMPORT_RUN_REASONS)
      if ('reason' in answer) return answer
      // Ein eben angelegter Basisordner braucht einen Wächter.
      parts.board.watch.showWorkflow(opened.environment, answer.root, sender)
      parts.board.watch.refreshWorkflow(sender)
      return answer.result
    }
  })
  return disposeAll([area, windows], parts.log)
}
