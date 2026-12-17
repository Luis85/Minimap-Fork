/**
 * Vorlagen verwalten (whiteboard-vorlagen/01, Entscheidungen 1 bis 3 und 8): ein Board als Vorlage
 * sichern, eine Vorlage umbenennen oder nach Bestätigung entfernen. Jede Anfrage trifft nur den
 * gewählten Bereich; danach lädt die Bibliothek neu. Ein Grund aus dem Hauptprozess steht im Dialog,
 * der Dialog bleibt dann offen. Abbruch schickt nichts.
 *
 * Wer die Dialoge zeigt, ruft `useWhiteboardTemplates` selbst auf und bekommt eigenen Zustand.
 */
import { computed, ref, shallowRef } from 'vue'
import type { WhiteboardGroupResult } from '../../../shared/contract/whiteboards'
import { fileProblemText } from '../../../shared/file-problem'
import { api } from '../app/api'
import { useWhiteboardLibraryStore } from '../stores/whiteboard-library'
import { useWhiteboardScopeStore } from '../stores/whiteboard-scope'
import { useWhiteboardTemplatesStore } from '../stores/whiteboard-templates'
import { useMessages } from './use-i18n'

interface Named {
  id: string
  name: string
}

/** Was gerade offen ist: ein Board sichern, eine Vorlage umbenennen oder entfernen. */
export type TemplateRequest =
  | { kind: 'save'; board: { path: string; name: string } }
  | { kind: 'rename'; template: Named }
  | { kind: 'remove'; template: Named }

export function useWhiteboardTemplates() {
  const t = useMessages()
  const scope = useWhiteboardScopeStore()
  const library = useWhiteboardLibraryStore()
  const view = useWhiteboardTemplatesStore()

  const request = shallowRef<TemplateRequest>()
  const busy = ref(false)
  const error = ref('')

  /** Die Vorlagen des gewählten Bereichs, so weit geladen; den Rest prüft der Hauptprozess. */
  const templates = computed(() => (library.library?.scope === scope.scope ? library.library.templates : []))

  function textOf(result: Exclude<WhiteboardGroupResult, { ok: true }>): string {
    const words = t.value.whiteboardTemplates.problem
    if ('refused' in result) return words[result.refused]
    return result.reason === 'exists' ? words.taken : fileProblemText(result, t.value.failures.file)
  }

  async function send(call: () => Promise<WhiteboardGroupResult>, done: () => void): Promise<void> {
    busy.value = true
    error.value = ''
    let result: WhiteboardGroupResult
    try {
      result = await call()
    } catch {
      result = { reason: 'failed', entry: '' }
    }
    busy.value = false
    if (!('ok' in result)) {
      error.value = textOf(result)
      return
    }
    request.value = undefined
    await library.load(scope.scope)
    done()
  }

  function ask(next: TemplateRequest): void {
    error.value = ''
    request.value = next
  }

  /** Sichert, benennt um oder entfernt, je nach offenem Dialog; `name` gilt nicht beim Entfernen. */
  async function submit(name = ''): Promise<void> {
    const open = request.value
    if (!open || busy.value) return
    const where = { scope: scope.scope }
    if (open.kind === 'save') {
      // Nach dem Sichern zeigt die Übersicht die Vorlagen, wie im Clickdummy.
      return send(() => api.whiteboards.saveTemplate({ ...where, path: open.board.path, name }), view.show)
    }
    if (open.kind === 'rename') {
      return send(
        () => api.whiteboards.renameTemplate({ ...where, id: open.template.id, name }),
        () => {}
      )
    }
    return send(
      () => api.whiteboards.removeTemplate({ ...where, id: open.template.id }),
      () => {}
    )
  }

  function cancel(): void {
    if (busy.value) return
    request.value = undefined
    error.value = ''
  }

  return {
    request,
    busy,
    error,
    templates,
    askSave: (board: { path: string; name: string }) => ask({ kind: 'save', board }),
    askRename: (template: Named) => ask({ kind: 'rename', template }),
    askRemove: (template: Named) => ask({ kind: 'remove', template }),
    submit,
    cancel
  }
}
