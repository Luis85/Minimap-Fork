import { computed, ref } from 'vue'
import type { Session } from '../../../shared/session'
import { startNewDrag, startSessionDrag, startShellDrag } from '../explorer/file-drag'
import type { Edge } from '../frame/layout'
import { edgeOfKey, pressedKey, type NewKind, type PickerChoice } from '../sessions/session-picker'
import type { useDragStore } from '../stores/drag'

type Drag = ReturnType<typeof useDragStore>
type NewCard = { what: NewKind; blocked: boolean }

/** Was die Wahl braucht; die Komponente reicht Store und Listen herein. */
interface ChoiceSources {
  sessions: () => readonly Session[]
  unavailable: (session: Session) => boolean
  shellAvailable: (id: string) => boolean
  newCards: () => readonly NewCard[]
  /** Für ein leeres Feld: Die Wahl kommt hinein, statt daneben. */
  into: () => boolean
  /** Nach der Wahl der Fokus auf den ersten Knopf zum Platzieren. */
  focusPlacement: () => Promise<void>
}

type ChoiceActions = Pick<
  Drag,
  | 'sessionDragStarted'
  | 'chooseNewAtEdge'
  | 'chooseShellAtEdge'
  | 'chooseSessionAtEdge'
  | 'chooseShellInto'
  | 'chooseSessionInto'
>

/**
 * Wählen und Ziehen im Popup „Daneben“ (infrastructure/24): eine Session, ein Terminal oder eine
 * Karte für Neues wählen und an eine Seite legen (Knopf oder Pfeiltaste) oder in ein leeres
 * Feld; oder den Eintrag an einen Rand ziehen. Gesperrtes lässt sich weder wählen noch ziehen.
 */
export function usePickerChoice(sources: ChoiceSources, actions: ChoiceActions) {
  const choice = ref<PickerChoice>()
  const selected = computed(() => {
    const now = choice.value
    return now?.kind === 'session' ? sources.sessions().find(({ id }) => id === now.id) : undefined
  })
  const selectedShell = computed(() => (choice.value?.kind === 'shell' ? choice.value.id : undefined))
  const chosenNew = computed(() => {
    const now = choice.value
    return now?.kind === 'new' ? sources.newCards().find(({ what }) => what === now.what) : undefined
  })
  /** Noch nichts gewählt, oder das Gewählte geht nicht (mehr). */
  const cannotChoose = computed(() => {
    if (chosenNew.value) return chosenNew.value.blocked
    if (selectedShell.value) return !sources.shellAvailable(selectedShell.value)
    return !selected.value || sources.unavailable(selected.value)
  })
  const pressed = computed(() => pressedKey(choice.value))

  async function pick(next: PickerChoice): Promise<void> {
    choice.value = next
    await sources.focusPlacement()
  }
  async function select(session: Session): Promise<void> {
    if (!sources.unavailable(session)) await pick({ kind: 'session', id: session.id })
  }
  async function selectShell(shell: { id: string }): Promise<void> {
    if (sources.shellAvailable(shell.id)) await pick({ kind: 'shell', id: shell.id })
  }
  async function selectNew(card: NewCard): Promise<void> {
    if (!card.blocked) await pick({ kind: 'new', what: card.what })
  }

  function choose(edge: Edge): void {
    if (cannotChoose.value) return
    if (chosenNew.value) actions.chooseNewAtEdge(edge, chosenNew.value.what)
    else if (selectedShell.value) actions.chooseShellAtEdge(edge, selectedShell.value)
    else if (selected.value) actions.chooseSessionAtEdge(edge, selected.value.id)
  }
  function chooseInto(): void {
    if (cannotChoose.value) return
    if (selectedShell.value) actions.chooseShellInto(selectedShell.value)
    else if (selected.value) actions.chooseSessionInto(selected.value.id)
  }
  /** Mit gewählter Session oder Karte legen die Pfeiltasten sie an die Seite, wie die Knöpfe. */
  function chooseByArrow(event: KeyboardEvent): void {
    const edge = edgeOfKey(event.key)
    if (!edge || sources.into() || cannotChoose.value || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    choose(edge)
  }

  function dragStart(event: DragEvent, session: Session): void {
    if (sources.unavailable(session) || !event.dataTransfer) return event.preventDefault()
    startSessionDrag(event.dataTransfer, session.id)
    actions.sessionDragStarted({ sessionId: session.id })
  }
  function dragShellStart(event: DragEvent, shell: { id: string }): void {
    if (!sources.shellAvailable(shell.id) || !event.dataTransfer) return event.preventDefault()
    startShellDrag(event.dataTransfer, shell.id)
    actions.sessionDragStarted({ shellId: shell.id })
  }
  function dragNewStart(event: DragEvent, card: NewCard): void {
    if (card.blocked || !event.dataTransfer) return event.preventDefault()
    startNewDrag(event.dataTransfer, card.what)
    actions.sessionDragStarted({ fresh: card.what })
  }

  return {
    cannotChoose,
    pressed,
    pick,
    select,
    selectShell,
    selectNew,
    choose,
    chooseInto,
    chooseByArrow,
    dragStart,
    dragShellStart,
    dragNewStart
  }
}
