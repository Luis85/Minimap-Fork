/**
 * Die Platte hinter der Vorschau als Ersatz für den Hauptprozess: Jedes Schreiben lässt sich je Datei anhalten, danach
 * gelingt oder scheitert es. Sie schreibt nur über den erwarteten Stand und meldet jeden neuen Stand an die Felder, die
 * die Datei gerade zeigen. Ohne DOM.
 */
import type { FakeApi } from '@tests/unit/fake-api'
import type { FilePreview, FileSaveResult } from '@src/shared/explorer'

type Request = Parameters<FakeApi['preview']['save']>[0]
type Outcome = 'ok' | 'fail'

/** Wie echt: Der Stand einer Datei hängt nur an ihrem Text. */
const hashOf = (text: string) => `#${text}`

/** Die Platte: hält Schreiben auf Wunsch an und merkt sich, was je in den Dateien stand. */
export function createDisk(files: Record<string, string>, api: FakeApi) {
  const texts = new Map(Object.entries(files))
  const written: { path: string; text: string }[] = []
  const holds = new Map<string, ((outcome: Outcome) => void)[]>()
  const held = new Set<string>()
  const shown = new Map<string, string>()

  const previewOf = (path: string): FilePreview => {
    const text = texts.get(path)!
    return { kind: 'text', text, truncated: false, hash: hashOf(text) }
  }
  function tell(path: string) {
    for (const [slot, at] of shown)
      if (at === path) api.emit('preview.update', { slot, path, preview: previewOf(path) })
  }
  function change(path: string, text: string) {
    texts.set(path, text)
    tell(path)
  }
  /** Liegt das Schreiben an, entscheidet erst `release`; geprüft wird der Stand danach. */
  async function save({ path, text, expectedHash, overwrite }: Request): Promise<FileSaveResult> {
    const outcome = held.has(path)
      ? await new Promise<Outcome>((resolve) => holds.set(path, [...(holds.get(path) ?? []), resolve]))
      : 'ok'
    if (outcome === 'fail') return { ok: false, reason: 'failed', message: 'Schreibschutz' }
    if (!overwrite && expectedHash !== hashOf(texts.get(path)!))
      return { ok: false, reason: 'changed', message: 'Geändert' }
    written.push({ path, text })
    change(path, text)
    return { ok: true, hash: hashOf(text) }
  }
  api.preview.save.mockImplementation(save)
  api.preview.show.mockImplementation(({ slot, path }) => {
    if (path === undefined) return void shown.delete(slot)
    shown.set(slot, path)
    void Promise.resolve().then(() => {
      if (shown.get(slot) === path) api.emit('preview.update', { slot, path, preview: previewOf(path) })
    })
  })
  return {
    text: (path: string) => texts.get(path)!,
    written,
    /** Ein anderes Programm ändert die Datei. */
    change,
    /** Ab jetzt wartet jedes Schreiben dieser Datei. */
    hold: (path: string) => void held.add(path),
    /** Wie viele Schreiben der Datei gerade warten. */
    waiting: (path: string) => holds.get(path)?.length ?? 0,
    /** Beendet das älteste wartende Schreiben der Datei. */
    release(path: string, outcome: Outcome = 'ok') {
      const [first, ...rest] = holds.get(path) ?? []
      holds.set(path, rest)
      first?.(outcome)
    },
    /** Ab jetzt schreibt die Datei wieder sofort. */
    free: (path: string) => void held.delete(path)
  }
}
