/**
 * Gruppe und Vorlage im Dialog „Neues Whiteboard“ (whiteboard-vorlagen/02, Entscheidungen 3, 4
 * und 8; Clickdummy `create`): Standard ist die leere Canvas, die Auswahl einer Vorlage zeigt die
 * Kopie, wie sie entstünde. Die Bezüge prüft der Hauptprozess dafür am Ort neuer Boards; was dort
 * nicht erreichbar ist, steht als leerer Platzhalter in der Vorschau und als Zahl darunter.
 *
 * Fehlt die Vorlage (beim Wählen oder beim Erstellen), lädt die Bibliothek neu und die Auswahl
 * springt auf die leere Canvas zurück; Name und Gruppe bleiben. Antworten zu einer früheren Auswahl
 * zählen nicht mehr. Die Gruppe steht zu Beginn auf der Gruppe, die die Übersicht zeigt.
 */
import { computed, ref, shallowRef, watch } from 'vue'
import type { WhiteboardScope, WhiteboardTemplatePreview } from '../../../shared/contract/whiteboard-library'
import type { FileReason } from '../../../shared/file-problem'
import { groupTree, parentChoices } from '../../../shared/whiteboards/group-tree'
import { api } from '../app/api'
import { useWhiteboardLibraryStore } from '../stores/whiteboard-library'
import { useWhiteboardOverviewStore } from '../stores/whiteboard-overview'
import { boardPreview, type BoardPreview, type PreviewProblem } from '../whiteboards/board-preview'

/** Was unter der Auswahl steht: lädt, die Kopie mit der Zahl ihrer Platzhalter, oder ein Grund. */
type ChoicePreview =
  | { kind: 'loading' }
  | { kind: 'ready'; preview: BoardPreview; neutral: number }
  | { kind: 'problem'; problem: PreviewProblem }

/** Leere Canvas statt einer Vorlage. */
export const BLANK = ''

const PROBLEMS: Partial<Record<FileReason, PreviewProblem>> = {
  'too-large': 'tooLarge',
  'not-text': 'invalid',
  outside: 'outside'
}

function previewOf(answer: WhiteboardTemplatePreview): ChoicePreview | 'gone' {
  if ('refused' in answer) return 'gone'
  if ('reason' in answer) {
    return { kind: 'problem', problem: PROBLEMS[answer.reason] ?? 'unreadable' }
  }
  return {
    kind: 'ready',
    preview: boardPreview({ kind: 'text', text: answer.text, hash: '' }),
    neutral: answer.neutral.length
  }
}

export function useWhiteboardCreateChoice(scope: () => WhiteboardScope, initialTemplate?: string) {
  const library = useWhiteboardLibraryStore()
  const overview = useWhiteboardOverviewStore()

  const loaded = computed(() => (library.library?.scope === scope() ? library.library : undefined))
  const templates = computed(() => loaded.value?.templates ?? [])
  const groups = computed(() => {
    const all = loaded.value?.groups ?? []
    return parentChoices(groupTree(all), all)
  })

  const group = ref(groups.value.some((choice) => choice.id === overview.view) ? overview.view : '')
  const template = ref(initialTemplate ?? BLANK)
  const preview = shallowRef<ChoicePreview>()
  /** Die gewählte Vorlage gab es nicht mehr; gilt bis zur nächsten Auswahl. */
  const gone = ref(false)
  let asked = 0

  /** Die Gruppe nur, wenn es sie im Bereich gibt; „Alle“ und „Ohne Gruppe“ sind keine. */
  const chosenGroup = computed(() =>
    groups.value.some((choice) => choice.id === group.value) ? group.value : undefined
  )
  const chosenTemplate = computed(() => (template.value === BLANK ? undefined : template.value))

  /** Die Vorlage gibt es nicht mehr: neu laden, zurück zur leeren Canvas. */
  async function forget(): Promise<void> {
    asked++
    template.value = BLANK
    preview.value = undefined
    gone.value = true
    await library.load(scope())
  }

  async function show(id: string): Promise<void> {
    const run = ++asked
    preview.value = { kind: 'loading' }
    let answer: WhiteboardTemplatePreview
    try {
      answer = await api.whiteboardLibrary.previewFromTemplate({ scope: scope(), id })
    } catch {
      answer = { reason: 'failed', entry: '' }
    }
    if (run !== asked) return
    const next = previewOf(answer)
    if (next === 'gone') return forget()
    preview.value = next
  }

  function choose(id: string): void {
    gone.value = false
    template.value = id
  }

  watch(
    template,
    (id) => {
      if (id === BLANK) {
        asked++
        preview.value = undefined
        return
      }
      void show(id)
    },
    { immediate: true }
  )

  return { templates, groups, group, template, preview, gone, chosenGroup, chosenTemplate, choose, forget }
}

export type WhiteboardCreateChoice = ReturnType<typeof useWhiteboardCreateChoice>
