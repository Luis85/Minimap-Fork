/**
 * Die Liste der Work Items aus den Dateien (azure-devops/05) und wie sie zuletzt dastand: Filter, zugeklappte Zeilen
 * und die Zeile, zu der „Zurück“ aus einer Datei führt. Das bleibt, solange die Verbindung dieselbe ist.
 */
import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import type { BacklogItem } from '../../../shared/azure-devops/backlog'
import type { AzureConnection } from '../../../shared/azure-devops/connection'
import { api } from '../app/api'
import { backlogRows, backlogTree, isFiltering, parentIds, type BacklogFilter } from '../azure-devops/backlog-tree'
import { followOnce } from '../composables/use-followers'
import { reportError } from '../errors/report-error'

/** Ab so vielen Work Items beginnt die Liste zugeklappt. */
const LARGE = 200
const noFilter = (): BacklogFilter => ({ query: '', type: '', state: '' })

export const useAzureBacklogListStore = defineStore('azure-backlog-list', () => {
  /** Fehlt, bis die Dateien einmal gelesen sind. */
  const items = shallowRef<readonly BacklogItem[]>()
  const filter = ref(noFilter())
  /** Fehlt, solange niemand etwas auf- oder zugeklappt hat. */
  const chosen = shallowRef<ReadonlySet<number>>()
  const current = ref<string>()
  const returnTo = ref<string>()
  let shownFor = ''
  let turn = 0

  const tree = computed(() => backlogTree(items.value ?? []))
  const closed = computed(
    () => chosen.value ?? (tree.value.items.length > LARGE ? parentIds(tree.value) : new Set<number>())
  )
  const filtering = computed(() => isFiltering(filter.value))
  const rows = computed(() => backlogRows(tree.value, filter.value, closed.value))

  async function refresh(): Promise<void> {
    const mine = ++turn
    try {
      const next = await api.azureDevOps.items()
      if (mine === turn) items.value = next
    } catch (error) {
      reportError('Work Items aus den Dateien lesen', error)
    }
  }

  /** Beginnt neu, sobald die Seite eine andere Verbindung zeigt; was davor gelesen wurde, kann noch zur alten gehören. */
  function show(connection: AzureConnection | undefined): void {
    const next = connection ? `${connection.organization}/${connection.project}` : ''
    if (next === shownFor) return
    shownFor = next
    turn++
    items.value = undefined
    chosen.value = undefined
    current.value = undefined
    returnTo.value = undefined
    resetFilter()
    if (connection) void refresh()
  }

  /** Solange die Seite steht, liest sie nach jedem Abruf und jeder Änderung der Dateien neu. */
  const follow = followOnce(() => {
    const stop = api.azureDevOps.onBacklogChanged((next) => {
      if (!next.running) void refresh()
    })
    api.azureDevOps.watch()
    return [stop, () => api.azureDevOps.unwatch()]
  })

  function resetFilter(): void {
    filter.value = noFilter()
  }

  function setOpen(ids: readonly number[], open: boolean): void {
    const next = new Set(closed.value)
    for (const id of ids) {
      if (open) next.delete(id)
      else next.add(id)
    }
    chosen.value = next
  }

  function toggleAll(): void {
    chosen.value = closed.value.size ? new Set() : parentIds(tree.value)
  }

  return {
    ...{ items, filter, filtering, closed, rows, current, returnTo },
    ...{ refresh, show, follow, resetFilter, setOpen, toggleAll }
  }
})
