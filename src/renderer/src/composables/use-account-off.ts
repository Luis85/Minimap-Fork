/**
 * Ob das Konto einer Session in diesem Projekt aus ist (mehrere-konten/19, D20). Kachel, Fußzeile und Chat nennen es
 * als Wort. Der Stand kommt aus dem Store `provider-settings`, der mit der Umgebung lädt; bis dahin gilt keins als aus.
 */
import { choiceAllows } from '../../../shared/accounts/instance'
import { accountOf, type AccountOwner } from '../sessions/session-identity'
import { useProviderSettingsStore } from '../stores/provider-settings'

export function useAccountOff(): (session: AccountOwner) => boolean {
  const settings = useProviderSettingsStore()
  return (session) => !choiceAllows(settings.current?.folderAccounts, accountOf(session))
}
