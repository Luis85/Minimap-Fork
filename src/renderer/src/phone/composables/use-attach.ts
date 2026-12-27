/**
 * Wie etwas an eine Nachricht kommt (remote-control/51, 52, 243): aus der Zwischenablage, der Auswahl des Systems, durch
 * Einfügen im Text oder Ziehen. Text aus der Zwischenablage landet an der Schreibmarke.
 */
import { computed, ref, watch, type Ref } from 'vue'
import { MESSAGE_LIMIT } from '../../../../shared/remote'
import { pastesOnTap, readClipboard } from '../clipboard'
import { useRemoteText } from './use-remote-text'
import type { ImageInput } from './use-images'

/** Warum hier nichts dazukam, unabhängig von einem Anhang. */
export type Refusal = 'here' | 'none' | 'denied'

/** Schreibt an die Schreibmarke, höchstens bis zur Grenze einer Nachricht. */
function write(field: HTMLTextAreaElement, text: string): void {
  const { selectionStart: from, selectionEnd: to, value } = field
  const room = MESSAGE_LIMIT - value.length + (to - from)
  const added = text.slice(0, Math.max(0, room))
  field.setRangeText(added, from, to)
  field.setSelectionRange(from + added.length, from + added.length)
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

export function useAttach(
  images: () => ImageInput | undefined,
  locked: () => boolean,
  field: Readonly<Ref<HTMLTextAreaElement | null>>,
  text: Ref<string>
) {
  const t = useRemoteText()
  const refusal = ref<Refusal>()
  async function add(files: readonly Blob[]): Promise<void> {
    const input = images()
    refusal.value = input ? undefined : 'here'
    if (!locked()) await input?.add(files)
  }
  /** Auf Knopfdruck: iOS bietet „Einfügen“ in einem Textfeld bei einem Bild nicht an. */
  async function paste(): Promise<void> {
    refusal.value = undefined
    const found = await readClipboard()
    if (locked()) return
    if ('reason' in found) refusal.value = found.reason
    else if (found.images.length) await add(found.images)
    else if (field.value) write(field.value, found.text)
  }
  /** Text geht vor: Wer aus einem Dokument kopiert, bekommt oft beides. */
  function receive(event: ClipboardEvent | DragEvent): void {
    const data = 'clipboardData' in event ? event.clipboardData : event.dataTransfer
    const files = [...(data?.files ?? [])]
    if (!files.length || data?.getData('text/plain')) return
    event.preventDefault()
    void add(files)
  }
  /** Aus der Auswahl des Systems. */
  function pick({ target }: Event): void {
    if (!(target instanceof HTMLInputElement)) return
    const files = [...(target.files ?? [])]
    // Dasselbe Foto noch einmal zu wählen, soll wieder zählen.
    target.value = ''
    if (files.length) void add(files)
  }
  /** Was sich gerade nicht anhängen lässt; ein Modell ohne Bilder nimmt noch Dateien. */
  const reason = computed(() => {
    const words = t.value.images
    const input = images()
    if (!input) return words.problem.here
    if (input.full) return words.full
    return input.allowed === false ? words.problem.model : undefined
  })
  const picks = computed(() => !!images() && !images()?.full)
  watch(text, () => (refusal.value = undefined))
  return { refusal, paste, receive, pick, reason, picks, pastes: pastesOnTap() }
}
