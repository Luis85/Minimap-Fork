/**
 * Die Release-Dateien der Umgebung dieses Fensters (ADR 0042, releases/04): der Stand aus dem Ereignis des
 * Hauptprozesses, solange die Ansicht „Releases“ zu sehen ist. Ein Stand mit kleinerer `revision` zählt nicht; der
 * Zähler des Fensters läuft im Hauptprozess über alle Beobachtungen weiter und wird darum auch hier nie zurückgesetzt.
 */
import { defineStore } from 'pinia'
import { computed, shallowRef, watch as observe } from 'vue'
import type { DiffView } from '../../../shared/git/diff-lines'
import {
  isFolderRead,
  type NewRelease,
  type ReleaseChange,
  type ReleaseFile,
  type ReleaseFolder,
  type ReleaseWriteReason
} from '../../../shared/releases/change'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'
import { releaseLists } from '../workflow/releases-view'
import { useEnvironmentStore } from './environment'

type Refused = { reason: ReleaseWriteReason }
/** `fileName`: die Datei, an der es lag; `null`, wenn es an keiner einzelnen lag. */
type FileRefused = Refused & { fileName: string | null }

export const useReleasesStore = defineStore('releases', () => {
  const environment = useEnvironmentStore()
  /** Noch nicht gemeldet: `undefined`. */
  const folder = shallowRef<ReleaseFolder | undefined>()
  const lists = computed(() => releaseLists(folder.value?.files ?? []))
  let revision = 0
  let users = 0
  let stop: (() => void) | undefined

  /** Beginnt zu beobachten; gibt zurück, was wieder loslässt. */
  function watch(): () => void {
    if (users++ === 0) {
      stop = api.releases.onState((next) => {
        if (next.revision <= revision) return
        revision = next.revision
        folder.value = { files: next.files, problem: next.problem }
      })
      api.releases.watch()
    }
    let released = false
    return () => {
      if (released) return
      released = true
      if (--users > 0) return
      stop?.()
      stop = undefined
      folder.value = undefined
      api.releases.unwatch()
    }
  }

  /** Die gelesene Datei; `undefined`, wenn es sie nicht gibt oder der Stand noch fehlt. */
  const fileOf = (fileName: string): ReleaseFile | undefined =>
    folder.value?.files.find((file) => file.fileName === fileName)

  // Der Hauptprozess beobachtet den Ordner, der beim `watch` offen war.
  observe(
    () => environment.environment?.path,
    () => {
      folder.value = undefined
      if (users > 0) api.releases.watch()
    }
  )

  /** Ob es die Datei noch gibt; solange der Stand fehlt oder der Ordner sich nicht lesen lässt, gilt sie. */
  const exists = (fileName: string): boolean => !folder.value || !isFolderRead(folder.value) || !!fileOf(fileName)

  /** Der Diff eines neuen Releases; schreibt nichts. */
  async function previewCreate(release: NewRelease): Promise<{ fileName: string; diff: DiffView } | Refused> {
    try {
      return await api.releases.previewCreate(release)
    } catch (error) {
      reportError('Release vergleichen', error)
      return { reason: 'failed' }
    }
  }

  /** Legt das Release nach dem gezeigten Diff an. */
  async function create(release: NewRelease): Promise<{ ok: true; fileName: string } | Refused> {
    try {
      return await api.releases.create(release)
    } catch (error) {
      reportError('Release anlegen', error)
      return { reason: 'failed' }
    }
  }

  /** Je Datei der Diff, wenn diese Änderungen geschrieben würden; schreibt nichts. */
  async function preview(
    changes: readonly ReleaseChange[]
  ): Promise<{ diffs: { fileName: string; diff: DiffView }[] } | FileRefused> {
    try {
      return await api.releases.preview([...changes])
    } catch (error) {
      reportError('Releases vergleichen', error)
      return { reason: 'failed', fileName: null }
    }
  }

  /** Schreibt nach dem gezeigten Diff alle Dateien, oder keine. `written`: was nach einem Abbruch geschrieben blieb. */
  async function save(
    changes: readonly ReleaseChange[]
  ): Promise<{ ok: true } | (FileRefused & { written: string[] })> {
    try {
      return await api.releases.save([...changes])
    } catch (error) {
      reportError('Releases speichern', error)
      return { reason: 'failed', fileName: null, written: [] }
    }
  }

  return { folder, lists, fileOf, watch, exists, previewCreate, create, preview, save }
})
