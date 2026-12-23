/**
 * Was die Einstellungen an den Konten ändern (mehrere-konten/06): eintragen, umbenennen, entfernen, an- und abmelden
 * (mehrere-konten/07) und den Kontozustand neu lesen. Die Liste selbst folgt dem Hauptprozess (`composables/use-accounts.ts`). Scheitert eine Anfrage ganz, gilt
 * sie als nicht gespeichert und steht im Protokoll.
 */
import { defineStore } from 'pinia'
import type { AccountReason, AccountView } from '../../../shared/accounts/account'
import type { LoginOptions, LoginReason } from '../../../shared/accounts/login'
import type { accounts as contract } from '../../../shared/contract/accounts'
import type { OutputOf } from '../../../shared/contract/define'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'

type Id = AccountView['id']
/** Wie das An- oder Abmelden endete, oder warum kein Befehl startete. */
export type LoginOutcome = OutputOf<typeof contract.login>

const unsaved: { reason: AccountReason; running?: number } = { reason: 'unsaved' }

export const useAccountsStore = defineStore('accounts', () => {
  const add = (input: { name: string; folder: string; create: boolean }) =>
    api.accounts.add({ provider: 'claude', ...input }).catch((error) => {
      reportError('Konto hinzufügen', error)
      return unsaved
    })
  const rename = (id: Id, name: string) =>
    api.accounts.rename({ id, name }).catch((error) => {
      reportError('Konto umbenennen', error)
      return unsaved
    })
  const remove = (id: Id) =>
    api.accounts.remove({ id }).catch((error) => {
      reportError('Konto entfernen', error)
      return unsaved
    })
  /** Liest den Zustand eines Kontos oder aller neu; das Ergebnis kommt mit der Liste. Wartet auf nichts. */
  function check(id?: Id): void {
    api.accounts.check(id === undefined ? {} : { id }).catch((error) => reportError('Kontozustand lesen', error))
  }
  /** Was die CLI des Kontos zum An- und Abmelden anbietet (mehrere-konten/07). */
  const loginOptions = (id: Id): Promise<LoginOptions | { reason: LoginReason }> =>
    api.accounts.loginOptions({ id }).catch((error) => {
      reportError('Anmeldebefehl lesen', error)
      return { reason: 'failed' }
    })
  /** Der Befehl im Terminal dieser Verbindung; antwortet erst mit seinem Ende. */
  const login = (input: Parameters<typeof api.accounts.login>[0]): Promise<LoginOutcome> =>
    api.accounts.login(input).catch((error) => {
      reportError('Konto an- oder abmelden', error)
      return { reason: 'failed' }
    })
  return { add, rename, remove, check, loginOptions, login }
})
