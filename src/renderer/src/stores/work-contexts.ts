import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { WorkContextEntry } from '../../../shared/work-contexts/entries'
import type {
  WorkContext,
  WorkContextAccess,
  WorkContextSummary,
  WorkContextUpdate
} from '../../../shared/work-contexts/model'
import type { TemplateId } from '../../../shared/work-contexts/templates'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'

type Problem = Exclude<WorkContextAccess<never>, { value: never }>

/**
 * Die Arbeitsstände des Projekts dieses Fensters (M15, Tickets 49 und 50): Liste, geöffneter Stand
 * mit Einträgen und offenen Konflikten und warum zuletzt etwas scheiterte. Eine Änderung aus einem
 * anderen Fenster liest den geöffneten Stand neu; Entwürfe hält `work-context-drafts.ts` getrennt.
 * Navigation und Editor (Ticket 53) zeigen sie.
 */
export const useWorkContextsStore = defineStore('work-contexts', () => {
  const contexts = ref<WorkContextSummary[]>([])
  const current = ref<WorkContext | null>(null)
  /** Der Grund des letzten Fehlschlags; `relink` mit Ursache, wenn der Ordner erst zuzuordnen ist. */
  const problem = ref<Problem | null>(null)
  /** Die Liste ist einmal geladen; vorher gilt jeder Stand als vorhanden (Zurück und Vor, Ticket 53). */
  const loaded = ref(false)
  /** Der zuletzt angefragte Stand. `undefined` vor dem ersten Öffnen, `null` nach dessen Löschung. */
  let wanted: string | null | undefined
  /** Archivierte Stände dieses Projekts, soweit bekannt: Zurück und Vor öffnen sie lesend (P1-10). */
  const archivedIds = ref<string[]>([])
  let latestList: symbol | undefined
  function knowArchived(ids: readonly string[]) {
    archivedIds.value = [...ids]
    const archived = new Set(ids)
    contexts.value = contexts.value.filter(({ id }) => !archived.has(id))
  }

  /**
   * Eine Antwort darf einen endgültig gelöschten Stand nicht zurückbringen (122). Alle laufenden
   * Anfragen für dieselbe ID teilen eine Marke. Löschen nimmt sie weg, auch bei erneutem Öffnen
   * bleibt die frühere Antwort ungültig. Im Fenster bleibt keine Liste gelöschter Stände zurück.
   */
  const marks = new Map<string, symbol>()
  function stillPresent(id: string) {
    const mark = marks.get(id) ?? Symbol()
    marks.set(id, mark)
    return () => marks.get(id) === mark
  }
  /** Bei Listen und Anlegen ist die ID erst mit der Antwort bekannt. Nur bis dahin zählen Löschungen mit. */
  const pending = new Set<Set<string>>()
  async function withDeletions<T>(read: (deleted: ReadonlySet<string>) => Promise<T>): Promise<T> {
    const deleted = new Set<string>()
    pending.add(deleted)
    try {
      return await read(deleted)
    } finally {
      pending.delete(deleted)
    }
  }
  function forget(id: string) {
    marks.delete(id)
    for (const deleted of pending) deleted.add(id)
    if (wanted === id) wanted = null
    if (current.value?.id === id) current.value = null
    contexts.value = contexts.value.filter((item) => item.id !== id)
    archivedIds.value = archivedIds.value.filter((item) => item !== id)
  }

  function settle<T>(reply: WorkContextAccess<T>): T | undefined {
    if ('reason' in reply) {
      problem.value = reply
      return undefined
    }
    problem.value = null
    return reply.value
  }
  /** Übernimmt einen bestätigten Stand; ein älterer als der geöffnete ersetzt ihn nicht. */
  function show(value: WorkContextUpdate | undefined, source: 'content' | 'lifecycle' = 'content') {
    if (!value) return undefined
    // Zur Wiederholung gehören Angaben über den Vorgang, die weder im Editor noch in der Liste stehen (121).
    const { operationRevision: _revision, operationConflicts: _conflictsAtWrite, ...context } = value
    // Archivieren hebt die Inhaltsrevision nicht an. Eine alte Schreibantwort ist keine Wiederherstellung.
    if (source === 'content' && context.state !== 'archived' && archivedIds.value.includes(context.id)) return context
    const open = current.value
    // Eine überholte Antwort darf auch die Liste nicht auf den alten Stand zurücksetzen.
    if (open?.id === context.id && open.revision > context.revision) return context
    const { entries: _entries, conflicts: _conflicts, ...summary } = context
    const at = contexts.value.findIndex(({ id }) => id === context.id)
    // Nach einem Wechsel kann nur noch die Liste die neuere Fassung kennen.
    const listed = contexts.value[at]
    if (listed && listed.revision > context.revision) return context
    if (wanted === undefined || wanted === context.id) current.value = context
    const others = archivedIds.value.filter((id) => id !== context.id)
    archivedIds.value = summary.state === 'archived' ? [...others, context.id] : others
    // Archivierte stehen nur im Archiv (Ticket 57), auch wenn der Editor sie zeigt.
    if (summary.state === 'archived') contexts.value = contexts.value.filter(({ id }) => id !== context.id)
    else if (at < 0) contexts.value = [...contexts.value, summary]
    else contexts.value = contexts.value.map((entry, index) => (index === at ? summary : entry))
    return context
  }

  const load = () =>
    withDeletions(async (deleted) => {
      const request = Symbol()
      latestList = request
      const archived = new Set(archivedIds.value)
      const reply = await api.workContexts.list()
      if (latestList !== request && loaded.value) return contexts.value
      const nowArchived = new Set(archivedIds.value)
      const listed = settle(reply)?.filter(({ id }) => !deleted.has(id) && (archived.has(id) || !nowArchived.has(id)))
      if (listed) {
        // Während die Liste unterwegs war, kann eine Bestätigung oder ein erneutes Lesen sie überholt haben.
        const known = new Map(contexts.value.map((entry) => [entry.id, entry]))
        const received = new Set(listed.map(({ id }) => id))
        // Nur die inzwischen wiederhergestellte Zeile fehlt. Die frischen Angaben zu anderen Ständen gelten.
        for (const id of archived) {
          const restored = known.get(id)
          if (restored && !deleted.has(id) && !nowArchived.has(id) && !received.has(id)) listed.push(restored)
        }
        contexts.value = listed.map((entry) => {
          const newer = known.get(entry.id)
          return newer && newer.revision > entry.revision ? newer : entry
        })
        loaded.value = true
      }
      return listed
    })
  /** Mit Vorlage kopiert der Bestand ihre Struktur und Rechte in den neuen Stand (Ticket 54). */
  function create(title: string, entries: WorkContextEntry[] = [], template?: TemplateId) {
    return insert(true, title, entries, template)
  }
  /**
   * Legt einen Stand an, ohne den geöffneten Editor zu wechseln (Ticket 59: aus einem Chat); die
   * Liste nimmt ihn auf, offene Stände und ihre Entwürfe bleiben, wie sie sind.
   */
  function add(title: string, entries: WorkContextEntry[], template?: TemplateId, packageOperation?: string) {
    return insert(false, title, entries, template, packageOperation)
  }
  function insert(
    select: boolean,
    title: string,
    entries: WorkContextEntry[],
    template?: TemplateId,
    packageOperation?: string
  ) {
    return withDeletions(async (deleted) => {
      const operationId = packageOperation ?? crypto.randomUUID()
      const reply = await api.workContexts.create({
        operationId,
        title,
        entries,
        ...(packageOperation && { purpose: 'package' as const }),
        ...(template && { template })
      })
      if ('value' in reply && deleted.has(reply.value.id)) return undefined
      const created = settle(reply)
      if (!created) return undefined
      if (select) {
        wanted = created.id
        return show(created)
      }
      if (!contexts.value.some(({ id }) => id === created.id)) {
        const { entries: _entries, conflicts: _conflicts, ...summary } = created
        contexts.value = [...contexts.value, summary]
      }
      return created
    })
  }
  /** Öffnet einen Stand; wurde inzwischen ein anderer angefragt (A, B, A), bleibt dessen Antwort außen vor. */
  async function open(id: string) {
    wanted = id
    return reread(id)
  }
  /** Die Meldung geht dem gewählten Stand nach. Sie ist selbst keine Navigation. */
  function refresh(id: string) {
    if ((wanted ?? current.value?.id) === id) return reread(id)
    return undefined
  }
  // Nach einem Editorwechsel gilt die Antwort nur noch für die Liste.
  function reconcileListedContext(reply: WorkContextAccess<WorkContext>, listed: WorkContextSummary | undefined) {
    if ('reason' in reply) return undefined
    return listed && reply.value.revision > listed.revision ? show(reply.value) : reply.value
  }
  function hasStaleArchiveState(context: WorkContext | undefined, id: string, archived: boolean) {
    return context && archived !== archivedIds.value.includes(id) && (context.state === 'archived') === archived
  }
  async function reread(id: string) {
    const valid = stillPresent(id)
    let requested = 0
    for (;;) {
      const archived = archivedIds.value.includes(id)
      const reply = await api.workContexts.read({ id })
      if (!valid()) return undefined
      const listed = contexts.value.find((entry) => entry.id === id)
      if (wanted !== undefined && wanted !== id) return reconcileListedContext(reply, listed)
      const context = settle(reply)
      const open = current.value
      // Bei einem Zustandswechsel während des Lesens noch einmal nachsehen, auch bei gleicher Revision.
      if (hasStaleArchiveState(context, id, archived)) continue
      // Beim Zurückwechseln kann die Liste schon neuer sein. Je höherer Revision höchstens einmal nachlesen.
      if (!context || !listed || listed.revision <= Math.max(context.revision, requested))
        return show(context, 'lifecycle')
      if (open?.id === id && open.revision >= listed.revision) return open
      requested = listed.revision
    }
  }
  /** Ob es den Stand im Projekt dieses Fensters gibt, auch archiviert; solange die Liste fehlt, ja. */
  const exists = (id: string): boolean =>
    !loaded.value || contexts.value.some((entry) => entry.id === id) || archivedIds.value.includes(id)

  /**
   * Ein anderes Fenster oder ein Agent hat geschrieben: neu lesen, Entwürfe bleiben unberührt. Die
   * Umgebung meldet an und mit ihr wieder ab (`use-environment-followers.ts`, Ticket 53).
   */
  const follow = followOnce(() => [
    api.workContexts.onChanged(({ id, revision }) => {
      const open = current.value
      if ((wanted ?? open?.id) === id && (open?.id !== id || open.revision < revision)) void reread(id)
      else if (contexts.value.some((entry) => entry.id === id && entry.revision < revision)) void load()
      // Ein neuer Stand aus einem anderen Fenster: Die Liste nimmt ihn auf.
      else if (loaded.value && !contexts.value.some((entry) => entry.id === id)) void load()
    })
  ])

  return {
    contexts,
    current,
    problem,
    loaded,
    archivedIds,
    knowArchived,
    stillPresent,
    withDeletions,
    forget,
    settle,
    show,
    load,
    create,
    add,
    open,
    refresh,
    exists,
    follow
  }
})
