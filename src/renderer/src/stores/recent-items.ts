/**
 * Zuletzt verwendet (suche/05, Q24): ein Spiegel der Liste des Hauptprozesses
 * für die Suche. In einem Ordner, was darin geöffnet wurde; auf der Startseite die
 * zuletzt geöffneten Ordner (Q26). Die Suche lädt beim Öffnen neu; was der
 * Nutzer öffnet, steht sofort vorn und geht an den Hauptprozess.
 */
import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { RecentEnvironment } from '../../../shared/environment'
import { withOpened, type RecentItem, type RecentKind } from '../../../shared/recent-items'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'

export const useRecentItemsStore = defineStore('recent-items', () => {
  const items = shallowRef<readonly RecentItem[]>([])
  const folders = shallowRef<readonly RecentEnvironment[]>([])
  let latest = 0

  /** Holt die Liste neu; eine ältere Antwort, die später kommt, gilt nicht mehr. */
  async function load(inEnvironment: boolean): Promise<void> {
    const ticket = ++latest
    try {
      if (inEnvironment) {
        const list = await api.recent.list()
        if (ticket === latest) items.value = list
      } else {
        const list = await api.environments.recent()
        if (ticket === latest) folders.value = list
      }
    } catch (error) {
      reportError('Zuletzt verwendet laden', error)
    }
  }

  /** Der Nutzer hat `id` geöffnet: vorn in seiner Art, gemerkt im Ordner des Fensters. */
  function note(kind: RecentKind, id: string): void {
    if (!id) return
    items.value = withOpened(items.value, { kind, id, openedAt: Date.now() })
    api.recent.note({ kind, id })
  }

  return { items, folders, load, note }
})
