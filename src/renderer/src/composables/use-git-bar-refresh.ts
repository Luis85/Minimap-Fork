/**
 * Wann die Git-Leiste neu liest (git/06): beim Öffnen, wenn sich Branch oder
 * Zustand des Checkouts ändern (die Statusleiste beobachtet beides schon, ADR
 * 0017) und wenn das Fenster den Fokus zurückbekommt. Kein eigener Abstand,
 * kein Fetch. Beim Schließen verfällt der Stand.
 */
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { useGitBranchStore } from '../stores/git-branch'
import { useGitBranchesStore } from '../stores/git-branches'
import { useGitCheckoutStore } from '../stores/git-checkout'
import { useGitHistoryStore } from '../stores/git-history'
import { useGitStashesStore } from '../stores/git-stashes'
import { useGitWorkingStore } from '../stores/git-working'
import { useDomEvent } from './use-dom-event'

export function useGitBarRefresh(): void {
  const working = useGitWorkingStore()
  const stashes = useGitStashesStore()
  const history = useGitHistoryStore()
  const checkout = useGitCheckoutStore()
  const branch = useGitBranchStore()
  const branches = useGitBranchesStore()

  function reload(): void {
    void working.load()
    void stashes.load()
    void history.load()
    void branches.load()
  }

  onMounted(reload)
  watch([() => checkout.checkout, () => branch.branch], reload)
  useDomEvent('window', 'focus', reload)
  onBeforeUnmount(() => {
    working.clear()
    stashes.clear()
    history.clear()
    branches.clear()
  })
}
