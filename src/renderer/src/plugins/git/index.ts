/**
 * Renderer-Teil der festen Kern-Erweiterung Git (architecture/130): ihr Eintrag in der Fußzeile (Branch und Zustand
 * des Checkouts, Knopf der Git-Leiste) an der Stelle vor den Wörtern der übrigen Erweiterungen, und die Git-Leiste in
 * der rechten Seitenleiste, solange sie offen ist. Die Komponenten und Stores der Leiste bleiben unter
 * `components/git-bar/` und `stores/git-*`; Prüfung eines Tickets, Diff im Feld und Worktrees lesen sie mit. Die
 * Felder aus Git meldet sie als `panes` an (architecture/134), `LayoutPane.vue` importiert sie nicht.
 */
import { defineAsyncComponent } from 'vue'
import { gitPlugin } from '../../../../shared/plugins/git'
import GitBar from '../../components/git-bar/GitBar.vue'
import GitStatusToggle from '../../components/git-bar/GitStatusToggle.vue'
import TicketChanges from '../../components/git-bar/TicketChanges.vue'
import { useGitBarStore } from '../../stores/git-bar'
import { defineRendererPlugin } from '../define'

export const gitRenderer = defineRendererPlugin(gitPlugin, {
  pages: {},
  commands: {},
  statusItems: [GitStatusToggle],
  rightBars: [{ open: () => useGitBarStore().open, component: GitBar }],
  // Die Felder aus Git (architecture/134): Sie laden erst, wenn es eins gibt (Budget für den Einstieg, performance/02).
  panes: {
    worktreeReview: defineAsyncComponent(() => import('../../components/git-bar/WorktreeReview.vue')),
    gitDiff: defineAsyncComponent(() => import('../../components/git-bar/GitDiffPane.vue')),
    gitRemote: defineAsyncComponent(() => import('../../components/git-bar/GitRemoteBranchesPane.vue')),
    // Die Prüfung eines Tickets zeigt sie sofort, wie vorher mit dem festen Import.
    ticketChanges: TicketChanges
  }
})
