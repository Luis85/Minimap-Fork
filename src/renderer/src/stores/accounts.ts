/**
 * Was die Einstellungen an den Konten ändern (mehrere-konten/06): eintragen, umbenennen, entfernen und den Kontozustand
 * neu lesen. Die Liste selbst folgt dem Hauptprozess (`composables/use-accounts.ts`). Scheitert eine Anfrage ganz, gilt
 * sie als nicht gespeichert und steht im Protokoll.
 */
import { defineStore } from 'pinia'
import type { AccountReason, AccountView } from '../../../shared/accounts/account'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'

type Id = AccountView['id']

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
  return { add, rename, remove, check }
})
