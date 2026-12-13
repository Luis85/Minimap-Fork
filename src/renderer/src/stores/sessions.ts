import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import type { Session } from '../../../shared/session'
import { followValue } from '../../../shared/contract/follow-value'
import { rasterRank } from '../sessions/raster-tiles'
import { readableError, type ReadableError } from '../errors/readable-error'
import { m } from '../composables/use-i18n'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import type { SessionId } from '../../../shared/brands'
import type { NativeReason } from '../../../shared/sessions/native-values'
import { useNativeChatStore } from './native-chat'

/** Beendet: Sie läuft nirgends mehr und liegt im Button „Beendet“, nicht im Raster. */
function isEnded({ status, location }: Session): boolean {
  return status === 'ended' && location === 'nowhere'
}

/** Die Sessions der Umgebung dieses Fensters. */
export const useSessionsStore = defineStore('sessions', () => {
  const chat = useNativeChatStore()
  /** `undefined`, solange noch keine Liste da ist. */
  const sessions = shallowRef<Session[]>()
  const failure = ref<ReadableError>()
  /**
   * Die Sessions für das Raster, nach Status. Die Liste kommt nach Startzeit,
   * und diese Folge bleibt innerhalb eines Status erhalten. Archivierte und
   * beendete stehen nicht darin.
   */
  const inRaster = computed(() =>
    sessions.value
      ?.filter((session) => !session.archived && !isEnded(session))
      .sort((a, b) => rasterRank(a.status) - rasterRank(b.status))
  )
  /** Beendete, die nicht archiviert sind. */
  /** Die neueste zuerst (U13). */
  const newestFirst = <T extends { lastActivity: number }>(list: T[]): T[] =>
    list.toSorted((a, b) => b.lastActivity - a.lastActivity)
  const ended = computed(() => sessions.value && newestFirst(sessions.value.filter((s) => !s.archived && isEnded(s))))
  const archived = computed(() => sessions.value && newestFirst(sessions.value.filter(({ archived }) => archived)))

  let terminalRows: Session[] | undefined
  let nativeRows: Session[] | undefined
  const loadingLists = ref(false)
  function combine() {
    loadingLists.value = !nativeRows || (!terminalRows && !failure.value)
    if (!nativeRows || (!terminalRows && !nativeRows.length)) return
    // Eine bereits geladene CLI-Liste kann beim Wechsel noch den nativen Thread enthalten.
    const managed = new Set(nativeRows.map((row) => row.id))
    sessions.value = [...nativeRows, ...(terminalRows ?? []).filter((row) => !managed.has(row.id))]
  }
  const nativeFailure = ref<NativeReason>()
  const retrying = ref(false)
  function applyNative(list: Awaited<ReturnType<typeof api.native.overview>>) {
    // Auch nach einer Löschung im zweiten Fenster keine Anhänge im Entwurf behalten.
    if (nativeRows && !list.reason && !nativeFailure.value) {
      const current = new Set(list.sessions.map((session) => session.id))
      for (const { id } of nativeRows) if (!current.has(id)) chat.discardDraft(id)
    }
    nativeFailure.value = list.reason
    nativeRows = list.sessions
    combine()
  }
  async function retryNative() {
    if (!nativeFailure.value || retrying.value) return
    retrying.value = true
    try {
      const list = await api.native.overview()
      if (nativeFailure.value) applyNative(list)
    } catch {
      if (nativeFailure.value) nativeFailure.value = 'unavailable'
    } finally {
      retrying.value = false
    }
  }
  /** Lädt die Liste und hält sie aktuell, solange das Fenster offen ist. */
  const follow = followOnce(() => {
    loadingLists.value = true
    nativeRows = undefined
    terminalRows = undefined
    return [
      followValue(api.native.onOverviewChanged, api.native.overview, applyNative, {
        revision: (list) => list.revision,
        onError: () => applyNative({ revision: 0, sessions: [], reason: 'unavailable' })
      }),
      followValue(
        api.sessions.onChanged,
        api.sessions.list,
        (list) => {
          terminalRows = list.sessions
          combine()
          failure.value = undefined
        },
        // Ein älterer Stand, der nach einem neueren ankommt, ändert nichts (technik/149).
        {
          revision: (list) => list.revision,
          onError: (error) => {
            failure.value = readableError(error)
            combine()
          }
        }
      )
    ]
  })

  /** Archiviert eine Session; Fehler und Hinweis behandelt der Aufrufer. */
  function archive(sessionId: SessionId): ReturnType<typeof api.sessions.archive> {
    return api.sessions.archive(sessionId)
  }

  /** Benennt eine Session um; Fehler und Hinweis behandelt der Aufrufer. */
  function rename(request: Parameters<typeof api.sessions.rename>[0]): ReturnType<typeof api.sessions.rename> {
    if (sessions.value?.some((item) => item.id === request.sessionId && item.kind === 'native')) {
      return api.native.rename(request).then((result) =>
        'reason' in result
          ? {
              ok: false as const,
              failure: { kind: 'unexpected' as const, message: m().sessionDialogs.newSession.native.failed }
            }
          : { ok: true as const }
      )
    }
    return api.sessions.rename(request)
  }

  async function manageNative(id: SessionId, action: 'close' | 'deleteHistory') {
    const result = await api.native[action](id)
    if (action === 'deleteHistory' && 'value' in result) chat.discardDraft(id)
    return result
  }
  return {
    sessions,
    loadingLists,
    inRaster,
    ended,
    archived,
    failure,
    follow,
    archive,
    rename,
    nativeFailure,
    retryNative,
    retrying,
    manageNative
  }
})
