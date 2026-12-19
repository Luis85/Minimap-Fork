/**
 * Renderer-Teil der festen Kern-Erweiterung Git (architecture/130): ihr Eintrag in der Fußzeile (Branch und Zustand
 * des Checkouts, Knopf der Git-Leiste) an der Stelle vor den Wörtern der übrigen Erweiterungen, und die Git-Leiste in
 * der rechten Seitenleiste, solange sie offen ist. Die Komponenten und Stores der Leiste bleiben unter
 * `components/git-bar/` und `stores/git-*`; Prüfung eines Tickets, Diff im Feld und Worktrees lesen sie mit.
 */
import { gitPlugin } from '../../../../shared/plugins/git'
import GitBar from '../../components/git-bar/GitBar.vue'
import GitStatusToggle from '../../components/git-bar/GitStatusToggle.vue'
import { useGitBarStore } from '../../stores/git-bar'
import { defineRendererPlugin } from '../define'

export const gitRenderer = defineRendererPlugin(gitPlugin, {
  pages: {},
  commands: {},
  statusItems: [GitStatusToggle],
  rightBars: [{ open: () => useGitBarStore().open, component: GitBar }]
})
