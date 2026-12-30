/** Entwürfe im offenen Fenster (release/08). Jede Eingabe geht unmittelbar an den Profilspeicher. */
import { computed, shallowReactive, shallowRef } from 'vue'
import type { FeedbackRow } from '../../../shared/contract/feedback'
import { refOf, type FeedbackDraft, type FeedbackFields } from '../../../shared/feedback'
import { untilAborted } from '../../../shared/util/until-aborted'
import { api } from '../app/api'
import { blankFeedback, summaryOf, tooLong } from '../frame/feedback'

type Receipt = NonNullable<Extract<Awaited<ReturnType<typeof api.feedback.read>>, { value: FeedbackDraft }>['unsaved']>

const unknown = { reason: 'unconfirmed' } as const
const closed = { reason: 'feedback-closed' } as const

/** Auch wenn die Verbindung zum Hauptprozess endet, bleibt die Eingabe im Dialog. */
export async function answer<T>(call: () => Promise<T>): Promise<T | typeof unknown> {
  try {
    return await call()
  } catch {
    return unknown
  }
}

/** Auch die Rückmeldung über IPC kann fehlen, nachdem der Aufruf selbst schon beendet ist. */
export function confirmed<T>(call: () => Promise<T>, timeout = 10_000) {
  return untilAborted(answer(call), AbortSignal.timeout(timeout), unknown)
}

export function createLocalFeedback() {
  const registration = shallowRef<number>()
  const rows = shallowRef<FeedbackRow[]>([])
  const draft = shallowRef<FeedbackDraft>()
  const fields = shallowRef<FeedbackFields>(blankFeedback())
  const version = shallowRef('')
  const receipts = shallowReactive(new Map<string, { revision: number; link: Receipt }>())
  // Auch eine noch nie aufgelistete Kennung kann während der ersten Lektüre schon verschwinden.
  const removed = new Set<string>()
  let listVersion = 0
  const pendingIssues = computed(() => Array.from(receipts.values(), ({ link }) => link.issue))
  const receipt = shallowRef<Receipt>()
  const dirty = shallowRef(false)
  // Während des Nachlesens ist der alte Text geschützt, aber keine neue Eingabe.
  const verifying = shallowRef(false)
  const saving = shallowRef(false)
  const failure = shallowRef<string>()
  const editable = computed(() => !draft.value || draft.value.status.kind === 'draft')
  let sequence = 0
  let input = 0
  let unconfirmed = false
  let waiting = Promise.resolve()
  let revoke: (() => void) | undefined

  // Bei einer Rückkehr aus der Liste bleibt ein bekannter Link bis zum Wechsel der Fassung sichtbar.
  function receiptOf(row: FeedbackDraft, unsaved?: Receipt) {
    if (unsaved) receipts.set(row.id, { revision: row.revision, link: unsaved })
    const known = receipts.get(row.id)
    if (row.status.kind === 'unclear' && known?.revision === row.revision) return known.link
    receipts.delete(row.id)
  }

  function forget(id: string) {
    removed.add(id)
    rows.value = rows.value.filter((row) => row.id !== id)
    receipts.delete(id)
  }

  /** Ein anderes Fenster kann den Link sichern oder die Rückmeldung bewusst entfernen. */
  function replaceRows(list: FeedbackRow[]) {
    listVersion++
    for (const { id } of list) removed.delete(id)
    rows.value = list
    for (const [id, known] of receipts) {
      const current = list.find((entry) => entry.id === id)
      if (current?.state !== 'unclear' || current.revision !== known.revision) receipts.delete(id)
    }
  }

  function select(row?: FeedbackDraft, unsaved?: Receipt): void {
    const protectedAlready = row && receipts.get(row.id)?.revision === row.revision
    receipt.value = row && receiptOf(row, unsaved)
    input++
    unconfirmed = false
    draft.value = row
    fields.value = row?.fields ?? blankFeedback()
    dirty.value = false
    verifying.value = false
    failure.value = undefined
    if (receipt.value && !protectedAlready) changed()
  }

  function remember(row: FeedbackDraft, sending?: true): void {
    removed.delete(row.id)
    const summary = summaryOf(row)
    const entry = sending ? { ...summary, sending } : summary
    rows.value = [entry, ...rows.value.filter((other) => other.id !== row.id)].sort((a, b) => b.updatedAt - a.updatedAt)
  }

  function withdraw() {
    revoke?.()
    revoke = undefined
  }

  function changed() {
    withdraw()
    if (registration.value) api.feedback.changed({ registration: registration.value })
  }

  /** Ohne Speicherauftrag erfährt der Hauptprozess nur, welche stille Prüfung nicht mehr gilt. */
  function conflict(reason: 'feedback-changed' | 'feedback-missing' | 'unconfirmed' | 'over-limit'): void {
    dirty.value = true
    failure.value = reason
    changed()
  }

  function begin(dialog: { registration: number; drafts: FeedbackRow[]; version: string }) {
    registration.value = dialog.registration
    version.value = dialog.version
    rows.value = dialog.drafts
    sequence = 0
    select()
  }

  function reset(): void {
    registration.value = undefined
    rows.value = []
    removed.clear()
    receipts.clear()
    version.value = ''
    waiting = Promise.resolve()
    saving.value = false
    revoke = undefined
    select()
  }

  function read(id: string) {
    const active = registration.value
    if (!active) return closed
    return confirmed(() => api.feedback.read({ registration: active, id }))
  }

  /** Der Link ist bestätigt. Bis zum Nachlesen schützt ihn die Rückfrage, auch neben einer anderen Eingabe. */
  function protectPending(attempt: FeedbackDraft, link: Receipt) {
    const { id, revision } = attempt
    const listed = rows.value.find((row) => row.id === id)
    if (!registration.value || !listed || listed.revision > revision || receipts.has(id)) return
    receipts.set(id, { revision, link })
    changed()
  }

  function checkPosted({ id, revision }: FeedbackDraft) {
    const listed = rows.value.find((item) => item.id === id)
    // Ohne Auswahl kann die Liste seit dem Wiederöffnen noch den laufenden Versuch zeigen.
    const pending = listed?.state === 'unclear' && listed.revision === revision + 1
    if (!listed || (!receipts.has(id) && (!pending || draft.value?.id === id))) return
    return checkEntry(id)
  }

  function applyEntry(id: string, reply: Awaited<ReturnType<typeof read>>, retry: boolean) {
    if ('reason' in reply) {
      if (reply.reason === 'feedback-missing') forget(id)
      return
    }
    // Ein zwischenzeitlich eingetroffener Beleg ist auch beim zweiten Lesen
    // geschützt. Nur eine neuere Fassung oder die Entfernung darf ihn ablösen.
    const known = receipts.get(id)
    const listed = rows.value.find((item) => item.id === id)
    if (reply.value.revision < Math.max(known?.revision ?? 0, listed?.revision ?? 0)) return
    if (retry) return protectRead(reply, listed)
    remember(reply.value, reply.sending)
    const link = receiptOf(reply.value, reply.unsaved)
    if (link && !known) changed()
    if (draft.value?.id === id && draft.value.revision === reply.value.revision) receipt.value = link
  }

  // Die Antwort zum Beginn kann bereits den Link enthalten. Er gilt auch nach der
  // Endemeldung, aber niemals nach einer bestätigten Entfernung oder neueren Fassung.
  function protectRead(reply: Awaited<ReturnType<typeof read>>, listed?: FeedbackRow) {
    if (!('value' in reply) || !reply.unsaved) return
    if (!listed || listed.revision < reply.value.revision) remember(reply.value)
    protectPending(reply.value, reply.unsaved)
  }

  /** Keine Änderung an der Auswahl oder ihrer Fehlermeldung. Bei einem Lesefehler bleibt der Beleg erhalten. */
  async function checkEntry(id: string, current: (row?: FeedbackDraft) => boolean | 'retry' = () => true) {
    const active = registration.value
    if (!active) return
    const snapshot = listVersion
    const reply = await read(id)
    if (active !== registration.value) return
    const valid = current('value' in reply ? reply.value : undefined)
    if (!valid || removed.has(id)) return
    // Auch eine leere neue Liste kann das Fehlen einer noch nie angezeigten Kennung bestätigen.
    if (snapshot !== listVersion && !rows.value.some((entry) => entry.id === id)) return
    applyEntry(id, reply, valid === 'retry')
  }

  /** Sofort abschicken, nur die Antworten in Aufrufreihenfolge auswerten. Keinen Text aus einer Antwort zurück ins Feld schreiben. */
  function save(asNew = false): void {
    const active = registration.value
    if (!active || !editable.value) return
    const mine = ++input
    if (asNew) {
      // Auch bei einem weiteren Schreibfehler oder zu langem Text bleibt das Original unangetastet.
      draft.value = undefined
      unconfirmed = false
    }
    if (tooLong(fields.value)) return conflict('over-limit')
    // Ein laufender Folgeauftrag ist auch dann ein sicherer Bezug, wenn eine frühere Antwort ausblieb.
    // Ohne ihn würde eine blinde Wiederholung womöglich einen zweiten Entwurf anlegen.
    if (unconfirmed && !saving.value) return conflict('unconfirmed')
    withdraw()
    dirty.value = true
    const current = draft.value
    const ref = saving.value ? { after: sequence } : current && refOf(current)
    const edit = { ref, fields: fields.value }
    const order = ++sequence
    saving.value = true
    failure.value = undefined
    const sent = confirmed(() => api.feedback.save({ registration: active, sequence: order, edit }))
    waiting = waiting.then(async () => {
      const result = await sent
      if (active !== registration.value) return
      if ('value' in result) {
        unconfirmed = false
        draft.value = result.value
        remember(result.value)
      } else if (result.reason === 'unconfirmed') unconfirmed = true
      if (order === sequence) saving.value = false
      if (mine !== input) return
      if ('reason' in result) failure.value = unconfirmed ? 'unconfirmed' : result.reason
      else dirty.value = false
    })
  }

  function update(patch: Partial<FeedbackFields>) {
    if (!registration.value || !editable.value) return
    fields.value = { ...fields.value, ...patch }
    save()
  }

  function unsaved() {
    return dirty.value || saving.value || receipts.size > 0
  }

  async function settled(): Promise<boolean> {
    const last = waiting
    await last
    return last === waiting && !unsaved()
  }

  /** Eine neue Eingabe während der Frage in einem anderen Fenster widerruft auch eine frühere Zustimmung. */
  async function leave(withdraw: () => void) {
    revoke = withdraw
    return settled()
  }

  return {
    registration,
    rows,
    draft,
    receipt,
    pendingIssues,
    replaceRows,
    forget,
    version,
    fields,
    dirty,
    verifying,
    saving,
    failure,
    editable,
    begin,
    reset,
    select,
    remember,
    protectPending,
    checkPosted,
    checkEntry,
    conflict,
    read,
    save,
    update,
    unsaved,
    settled,
    leave
  }
}
