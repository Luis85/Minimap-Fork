import { computed, onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue'
import type { FilePreview } from '../../../shared/explorer'
import type { DraftWrite, StoredDraft } from '../../../shared/markdown-draft'
import type { createEditorSession } from './use-editor-session'
import { useEditingStore } from '../stores/editing'
import { api } from '../app/api'

type Session = ReturnType<typeof createEditorSession>

/**
 * Getrennt von der Speicherautomatik der Projektdatei. Pro Ansicht schreibt nur ein Auftrag zugleich. `settled`: Kam
 * der Entwurf aus einem Feld, dessen Tab hinten stand (app-rahmen/94), wartet das Lesen, bis dessen Sicherung steht;
 * nur die übergebene Revision gehört diesem Feld, selbst wenn Text und Grundstand inzwischen anders sind.
 */
export function useMarkdownDraft(
  path: string,
  session: Session,
  preview: Readonly<Ref<FilePreview | undefined>>,
  settled: Readonly<Ref<Promise<string | undefined> | undefined>>
) {
  const { model, guard, discardedBackup } = session
  const editing = useEditingStore()
  const offer = shallowRef<StoredDraft>()
  const failure = ref<'unavailable' | 'changed'>()
  const busy = ref(false)
  const readOnly = computed(() => {
    const current = preview.value
    if (!current) return false
    return current.kind === 'text'
      ? !!current.readOnly || current.truncated || !!current.markdownMode
      : current.kind !== 'unavailable' || current.reason !== 'missing'
  })
  const canRestore = computed(
    () => !!preview.value && !readOnly.value && !model.dirty.value && !model.saving.value && !busy.value
  )
  // undefined: Die Sicherung ist noch nicht sicher gelesen. Bis dahin bleibt sie unangetastet.
  let stored: StoredDraft | null | undefined
  /** Die übergebene oder ausdrücklich wiederhergestellte Revision, auch über weitere Feldwechsel hinweg. */
  let claimed: string | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let queued = false
  let pending: Promise<void> | undefined
  let closingRevision: string | undefined
  let transferred = false

  function wanted(): DraftWrite['draft'] {
    const base = model.base.value
    if (!base || !model.dirty.value || session.draftDiscarded.value) return null
    return { text: model.draft.value, baseHash: base.hash, ...(base.text === undefined ? {} : { baseText: base.text }) }
  }

  /** Kam „Verwerfen“ während des Schreibens, gilt es noch für genau diese Antwort.
   * Das nächste Schreiben ersetzt sie auch bei gleichem Text und prüft dabei ihre Revision. */
  function acceptBackup(next: StoredDraft | null, before: typeof discardedBackup.value) {
    failure.value = undefined
    claimed = undefined
    stored = next
    const discarded = discardedBackup.value
    if (next && discarded && discarded !== before) discarded.revision = next.revision
    else discardedBackup.value = undefined
  }

  /** Eine abgewiesene Löschung kann bedeuten, dass die eigene Sicherung schon fehlt.
   * Vor dem nächsten Schreiben nachsehen, ob dort inzwischen eine fremde Fassung liegt. */
  function shouldReadAgain(previous: StoredDraft, draft: DraftWrite['draft']) {
    return (
      previous === offer.value ||
      previous.revision === claimed ||
      (draft === null && previous.revision === discardedBackup.value?.revision)
    )
  }

  async function write(draft: DraftWrite['draft']): Promise<boolean> {
    const previous = stored
    const before = discardedBackup.value
    busy.value = true
    const response = await editing
      .writeDraft({ path, draft, expected: previous?.revision ?? null })
      .catch(() => undefined)
    if (previous !== stored) return false
    busy.value = false
    if (!response || 'reason' in response) {
      if (response?.reason === 'changed' && previous && shouldReadAgain(previous, draft)) {
        claimed = undefined
        await refreshOffer()
      } else failure.value = response?.reason ?? 'unavailable'
      return false
    }
    acceptBackup(draft && response.revision ? { ...draft, revision: response.revision } : null, before)
    return true
  }

  async function flush(): Promise<void> {
    clearTimeout(timer)
    timer = undefined
    if (stored === undefined || offer.value) return
    if (busy.value) {
      queued = true
      return
    }
    const draft = wanted()
    const replace = stored && stored.revision === discardedBackup.value?.revision
    if (!replace && stored?.text === draft?.text && stored?.baseHash === draft?.baseHash) {
      failure.value = undefined
      return
    }
    queued = false
    // Die Übergabe wartet auch auf eine inzwischen vorgemerkte Eingabe.
    pending = write(draft).then(async (written) => {
      // Auch bei abgelehnter Löschung muss eine inzwischen vorgemerkte Eingabe noch hinaus.
      if (queued && (written || (draft === null && discardedBackup.value && wanted()))) await flush()
    })
    await pending
  }

  async function load(): Promise<void> {
    busy.value = true
    const source = settled.value
    const revision = await source
    if (source !== settled.value) return
    const response = await api.preview.readMarkdownDraft(path).catch(() => undefined)
    if (source !== settled.value) return
    // Beim Verwerfen stand die Revision der Übergabe womöglich noch aus.
    if (source && discardedBackup.value?.revision === source) discardedBackup.value.revision = revision
    busy.value = false
    if (!response || 'reason' in response) {
      claimed ??= revision
      failure.value = 'unavailable'
      return
    }
    failure.value = undefined
    offer.value = undefined
    stored = response.draft
    if (stored && stored.revision !== revision && stored.revision !== claimed) {
      claimed = undefined
      offer.value = stored
      return
    }
    claimed = stored?.revision
    await flush()
  }

  function refreshOffer() {
    stored = undefined
    offer.value = undefined
    return load()
  }

  function restore(): void {
    const saved = offer.value
    if (!saved || !canRestore.value || !preview.value) return
    claimed = saved.revision
    // Bei einer Rücknahme während des Schreibens kann die Sicherung noch auf dem alten Grundstand beruhen.
    // Erst wenn dessen Hash noch stimmt, ist der gleiche Text auch auf der Platte bestätigt.
    const text = saved.text === saved.baseText ? undefined : saved.baseText
    // Die Wahl gilt dieser Sicherung. Ein früheres „Verwerfen“ kann denselben Wortlaut betroffen haben.
    session.restore({ draft: saved.text, base: { hash: saved.baseHash, text } })
    // Der vorhandene Konfliktweg prüft den letzten Stand, auch bei Löschen und Umbenennen.
    model.accept(preview.value)
    session.autoSaveChanged(editing.autoSave)
    // Auch bei unverändertem Text muss die Sicherung noch da sein. Sonst würde
    // der Vergleich in flush gar keinen Schreibversuch auslösen (dateien/99).
    pending = refreshOffer()
  }

  function discardOffer() {
    if (!offer.value || busy.value) return
    pending = write(null).then(async (written) => {
      if (!written) return
      offer.value = undefined
      await flush()
    })
    return pending
  }

  function retry(): void {
    if (stored === undefined || failure.value === 'changed') pending = refreshOffer()
    else if (offer.value) void discardOffer()
    else void flush()
  }

  // Das Fenster bleibt bis zur letzten Rückfrage bedienbar. Eine spätere Änderung
  // bekommt sofort eine neue Revision, auf die sich das Verwerfen nicht bezieht.
  guard.draftRevision = async (purpose) => {
    const current = wanted()
    if (purpose === 'transfer') transferred = true
    else if (!current) return undefined
    await pending
    await flush()
    // Nach einem Lesefehler darf nur das nächste Feld die gewählte Revision
    // erneut abgleichen. Als Bestätigung beim Schließen genügt sie nicht.
    if (purpose === 'transfer' && stored === undefined) return claimed
    if (!stored || offer.value) return undefined
    // Beim Feldwechsel zählt die tatsächlich gesicherte Fassung. Bis zum Lesen können
    // Schreibantwort und weitere Eingaben den Text oder den Grundstand geändert haben.
    if (purpose === 'transfer') return stored.revision
    if (stored.text !== current?.text || stored.baseHash !== current.baseHash) return undefined
    closingRevision = stored.revision
    return closingRevision
  }

  guard.discardDraft = () => {
    session.confirmDiscard()
    // Auch wenn erst das Löschen scheitert, braucht die nächste Eingabe eine eigene Revision (101).
    if (session.draftDiscarded.value)
      discardedBackup.value = { revision: stored === undefined ? (claimed ?? settled.value) : stored?.revision }
    void flush()
  }

  // Erste Änderung und Speichern sofort. Weitere Eingaben bündeln, ohne eine Schreibpause abzuwarten.
  watch([model.draft, model.base, model.dirty, session.draftDiscarded], () => {
    // Das bestätigte Verwerfen räumt sofort auf, auch bei abgehängtem Feld.
    if (session.draftDiscarded.value) return
    // Auch eine Rücknahme während des Schreibens braucht sofort eine neue Sicherung.
    const undone = model.saving.value && model.base.value?.text === model.draft.value
    if (undone || !model.dirty.value || !stored || closingRevision === stored.revision) void flush()
    else if (timer === undefined)
      timer = setTimeout(() => {
        timer = undefined
        void flush()
      }, 250)
  })
  // Eine spätere Übergabe macht auch eine schon gelesene Sicherung ungültig.
  // Vor dem ersten Abgleich der neuen Ansicht darf keine Eingabe die alte Revision ersetzen.
  guard.pendingDraft = () => busy.value
  watch(
    settled,
    (source) => {
      // Eine eigene Eingabe mit bekannter Sicherung bleibt in der laufenden Schreibfolge.
      if (!source || (model.dirty.value && stored !== undefined && !offer.value)) return
      // Ein reiner Abgleich hebt die Wahl im neuen Feld auch nach einer
      // Rücknahme nicht auf. load prüft beide Revisionen am gelesenen Stand.
      pending = refreshOffer()
    },
    { immediate: true, flush: 'sync' }
  )
  // Nach dem Abbau beobachtet niemand mehr, ob der Auftrag den Entwurf bestätigt
  // oder ob nach einem Fehler die Rücknahme wieder dem alten Stand entspricht.
  // Nach einer Übergabe gehört die Sicherung dem neuen Feld.
  async function finishBackup(): Promise<void> {
    const held = model.snapshot()
    await flush()
    if (!held?.pending) return
    const saved = await held.pending.done
    const written = saved.confirmed && saved.written === held.draft
    const undone =
      saved.failure && held.base.hash !== null && held.draft === held.base.text && model.base.value === held.base
    if (model.dirty.value || (!written && !undone)) return
    await pending
    if (!stored || transferred || stored.text !== held.draft) return
    // Zwischen zwei Bestätigungen kann die Sicherung schon auf dem ersten geschriebenen Stand beruhen.
    if (written || stored.baseHash === held.base.hash) await flush()
  }

  onScopeDispose(() => void finishBackup())

  return { offer, failure, busy, readOnly, canRestore, restore, discardOffer, retry }
}
