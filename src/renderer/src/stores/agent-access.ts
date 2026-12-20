import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { AccessDuration, AccessLevel, GrantLevel } from '../../../shared/agent-api/access'
import type { PreGrantRow, WindowAccess } from '../../../shared/agent-api/access-overview'
import type { AccessHolder } from '../../../shared/agent-api/caller'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { reportError } from '../errors/report-error'

const EMPTY: WindowAccess = { grants: [], requests: [] }

/**
 * Der Zugriff der Agenten-API in diesem Fenster (agenten-zugriff/17): erteilte Zugriffe und offene Anfragen seiner Umgebung,
 * „Erteilen“, „Ablehnen“, „Beenden“, „Alle beenden“ und „Vorab erteilt“. Entschieden wird im Hauptprozess; jede
 * Änderung kommt mit dem neuen Stand (`agent-access.changed`).
 */
export const useAgentAccessStore = defineStore('agent-access', () => {
  const access = shallowRef<WindowAccess>(EMPTY)
  const preGrants = shallowRef<readonly PreGrantRow[]>([])
  /** Die Zeilen „Vorab erteilt“ werden nur gelesen, solange der Abschnitt zu sehen ist. */
  let preGrantsShown = 0

  async function loadPreGrants(): Promise<void> {
    if (preGrantsShown > 0)
      preGrants.value = await api.agentAccess.preGrants().catch((error: unknown) => {
        reportError('Vorab erteilte Zugriffe lesen', error)
        return preGrants.value
      })
  }

  const follow = followOnce(() => {
    const stop = api.agentAccess.onChanged((next) => {
      access.value = next
      void loadPreGrants()
    })
    api.agentAccess
      .list()
      .then((next) => (access.value = next))
      .catch((error: unknown) => reportError('Zugriff lesen', error))
    return [stop]
  })

  /** Der Abschnitt *Zugriff* der Einstellungen ist zu sehen; das Ergebnis meldet ihn wieder ab. */
  function showPreGrants(): () => void {
    preGrantsShown++
    void loadPreGrants()
    return () => void preGrantsShown--
  }

  const run = (operation: string, work: Promise<unknown>): Promise<void> =>
    work.then(
      () => undefined,
      (error: unknown) => reportError(operation, error)
    )

  return {
    access,
    preGrants,
    follow,
    showPreGrants,
    grant: (holder: AccessHolder, level: GrantLevel, duration: AccessDuration) =>
      run('Zugriff erteilen', api.agentAccess.grant({ holder, level, duration })),
    decline: (holder: AccessHolder) => run('Zugriff ablehnen', api.agentAccess.decline({ holder })),
    revoke: (holder: AccessHolder) => run('Zugriff beenden', api.agentAccess.revoke({ holder })),
    revokeAll: () => run('Alle Zugriffe beenden', api.agentAccess.revokeAll()),
    setPreGrant: (holder: AccessHolder, level: AccessLevel) =>
      run('Vorab erteilen', api.agentAccess.setPreGrant({ holder, level }))
  }
})
