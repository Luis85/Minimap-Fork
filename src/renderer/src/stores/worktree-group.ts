import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useEnvironmentStore } from './environment'
import { useSidebarStore } from './sidebar'
import { useViewStore } from './view'

/**
 * Die Gruppe Worktrees unter Arbeitsstände (M15, D46, Ticket 74; Clickdummy `treeList`): aufgeklappt
 * oder zu, je Fenster und nicht gemerkt. Sie beginnt aufgeklappt wie im Clickdummy; so öffnet auch
 * ein gemerktes `worktrees` sie offen. Steht ein Worktree im Hauptbereich, klappt sie auf, damit
 * seine Zeile als aktuelle sichtbar bleibt.
 */
export const useWorktreeGroupStore = defineStore('worktree-group', () => {
  const view = useViewStore()
  const open = ref(true)

  watch(
    () => view.worktree,
    (shown) => {
      if (shown) open.value = true
    }
  )

  function toggle(): void {
    open.value = !open.value
  }

  /**
   * Die früheren Wege in den Bereich Worktrees (Gehe zu, Suchtreffer): wählt Arbeitsstände im
   * Ribbon dieser Umgebung und klappt die Gruppe auf.
   */
  function reveal(): void {
    const environment = useEnvironmentStore().environment
    if (environment) useSidebarStore().setArea(environment.path, 'workContexts')
    open.value = true
  }

  return { open, toggle, reveal }
})
