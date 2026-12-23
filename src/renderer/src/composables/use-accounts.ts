/**
 * Die Konten der Anbieter mit ihren selbst vergebenen Namen (mehrere-konten/09), in der Reihenfolge des Eintragens. Sie
 * folgen jeder Änderung, auch aus einem anderen Fenster.
 */
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import type { AccountView } from '../../../shared/accounts/account'
import { followValue } from '../../../shared/contract/follow-value'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'

export function useAccounts() {
  const accounts = shallowRef<AccountView[]>([])
  let stop: (() => void) | undefined
  onMounted(() => {
    stop = followValue(api.accounts.onChanged, api.accounts.list, (list) => (accounts.value = list), {
      onError: (error) => reportError('Konten lesen', error)
    })
  })
  onBeforeUnmount(() => stop?.())
  /** Je Instanz der Name des Kontos; leer, solange kein Anbieter mehr als ein Konto hat (Q7). */
  const names = computed(() => {
    const several = ({ provider }: AccountView) =>
      accounts.value.filter((account) => account.provider === provider).length > 1
    return new Map<string, string>(accounts.value.filter(several).map(({ id, name }) => [id, name]))
  })
  return { accounts, names }
}
