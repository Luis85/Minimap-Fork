/** Die Wege unter „Checks“ (checks/14): Sie stehen unter den Einstellungen, auch eine Bitte, die man von dort aus öffnet. */
import type { Ref } from 'vue'
import type { RemoteAccess } from '../../../../shared/remote/checks'
import type { RemoteGrant } from '../../../../shared/remote/grants'
import type { CheckPlace, Route } from '../route'

interface Parts {
  route: Readonly<Ref<Route>>
  go: (next: Route, from?: string) => void
  /** Schlägt die erste Nachricht des neuen Chats vor. */
  propose: (text: string) => void
}
const checks = { tab: 'device', checks: true } as const

export function useCheckWays({ route, go, propose }: Parts) {
  /** Worüber die geöffnete Bitte liegt: die Checks oder die Chats. */
  const underGrant = (): Route => (route.value.checks ? checks : { tab: 'chats' })
  return {
    openChecks: (from?: string): void => go(checks, from),
    openCheck: (check: CheckPlace): void => go({ ...checks, check }),
    /** Der Inhalt eines Checks vor der Freigabe. */
    openApproval: (check: CheckPlace): void => go({ ...checks, check, approving: true }),
    openAccess: (access: RemoteAccess): void => go({ ...checks, access }),
    /** Eine Bitte um Freigabe. */
    openGrant: (grant: RemoteGrant): void => go({ ...underGrant(), grant }),
    closeGrant: (id: string): void => go(underGrant(), id),
    underGrant,
    /** Ein neuer Chat über einen Check. */
    talkAbout(text: string): void {
      go({ tab: 'chats', form: true })
      propose(text)
    }
  }
}
