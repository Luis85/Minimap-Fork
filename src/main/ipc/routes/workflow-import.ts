/**
 * „Anforderungen importieren“ (workflow-board/60): Quelle wählen, Übersicht, Vorschau und Import für ein Fenster. Die
 * Route öffnet den Dialog und bildet das Token des Fensters auf den Pfad der Quelle ab; der Pfad bleibt im Hauptprozess.
 * Alles andere fragt sie mit diesem Pfad am Tor (`import-requirements.ts`, workflow-board/84), wie CLI und Agenten.
 */
import { randomUUID } from 'node:crypto'
import { basename } from 'node:path'
import {
  boardOpenImportSource,
  boardPreviewImport,
  boardRunImport,
  boardSurveyImport
} from '../../../shared/agent-api/operations/import-requirements'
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
import {
  windowChanges,
  windowServices,
  type AgentOperationParts,
  type EnvironmentOfWindow,
  type WindowServiceParts
} from './agent-operations'
import { askOperation } from './gate-answers'
import type { WorkflowParts } from './workflow'

/** Was die Routen des Imports brauchen; der Rest wie beim Board. */
interface WorkflowImportParts extends Pick<WorkflowParts, 'log'>, WindowServiceParts {
  system: { dialog: Pick<DialogHost, 'chooseFolder'> }
  scopes: { scopeOf: ScopeOf }
  operations: AgentOperationParts
}

/** Die gewählte Quelle eines Fensters; ihr Pfad bleibt im Hauptprozess. */
interface Selection {
  token: string
  opened: EnvironmentOfWindow
  source: string
}

/** Was der Dienst für ein Fenster hält. Endet es, gibt es das frei. */
class ImportWindow implements Disposable {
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
      void place.use('requirementsImport', async (imports) => imports.release())
    }
  }

  dispose(): void {
    this.release()
  }
}

const unknown = { reason: 'unknown-token' } as const

const isRefused = <A extends object>(answer: A): answer is Extract<A, Refused<string>> => 'reason' in answer

/** Die Antwort der Operation mit den Gründen des Vertrags; was er hier nicht nennt, heißt `failed`. */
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
  const open = askOperation(parts.operations, boardOpenImportSource)
  const survey = askOperation(parts.operations, boardSurveyImport)
  const preview = askOperation(parts.operations, boardPreviewImport)
  const run = windowChanges(parts.operations, boardRunImport)
  const windows = new WindowPart<ImportWindow>()
  /** Der Pfad hinter dem Token, solange das Fenster noch denselben Ordner zeigt. */
  function selected(sender: WindowConnection, token: string): string | undefined {
    const current = windows.find(scopeOf(sender))?.current
    const shown = servicesOf(sender)
    if (current?.token !== token || 'reason' in shown) return undefined
    return current.opened.environment === shown.environment ? current.source : undefined
  }
  const area = router.area(workflowImport, {
    choose: async (_input, sender) => {
      const opened = servicesOf(sender)
      if ('reason' in opened) return opened
      const source = await parts.system.dialog.chooseFolder(sender)
      if (source === null) return { reason: 'cancelled' as const }
      // Gewählt hat er für den Ordner, den das Fenster beim Klick zeigte.
      const now = servicesOf(sender)
      if ('reason' in now || now.environment !== opened.environment) return { reason: 'cancelled' as const }
      const scope = scopeOf(sender)
      const window = windows.of(scope, () => new ImportWindow())
      window.opening(opened)
      const answer = told(await open({ source }, sender), IMPORT_CHOOSE_REASONS)
      // Das Fenster schloss oder lud neu, während der Dienst las: Niemand gäbe die Quelle später frei.
      if (windows.find(scope) !== window) window.release()
      if ('reason' in answer) return answer
      const selection: Selection = { token: randomUUID(), opened, source }
      if (windows.find(scope) === window) window.release(selection)
      return { token: selection.token, name: basename(source), ...answer }
    },
    survey: async ({ token, fields }, sender) => {
      const source = selected(sender, token)
      return source === undefined ? unknown : told(await survey({ source, fields }, sender), IMPORT_SURVEY_REASONS)
    },
    preview: async ({ token, mapping }, sender) => {
      const source = selected(sender, token)
      return source === undefined ? unknown : told(await preview({ source, mapping }, sender), IMPORT_PLAN_REASONS)
    },
    release: ({ token }, sender) => {
      const window = windows.find(scopeOf(sender))
      if (window?.current?.token === token) window.release()
    },
    run: async ({ token, mapping }, sender) => {
      const source = selected(sender, token)
      if (source === undefined) return unknown
      const last = await run({ source, mapping }, sender, ({ done, total }) => {
        if (done > 0) publish(sender, workflowImport.progress, { token, done, total })
      })
      const answer = told(last, IMPORT_RUN_REASONS)
      if ('reason' in answer) return answer
      if (!('result' in answer) || !answer.result) return { reason: 'failed' as const }
      const { epics, created, failed } = answer.result
      return { epics, created, failed }
    }
  })
  return disposeAll([area, windows], parts.log)
}
