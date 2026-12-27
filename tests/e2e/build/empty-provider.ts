// Ein Zusatzanbieter, der antwortet, aber keine Sessions kennt: so verhält sich Gemini in der App ohne sein Programm.
// Die übrigen Journeys laufen ohne; mit ihm (`MINIMAP_E2E_LEERER_ANBIETER=1`, der Kern ohne Fenster) zeigt sich, ob ein
// Ausfall von Claude hinter seiner Antwort verschwindet (agenten-zugriff/33, M2-19).
import type { ProviderInstance } from '../../../src/main/ports/provider-instance'

const nothing = async () => undefined

const emptyProvider: ProviderInstance = {
  instanceId: 'gemini',
  // Ohne ihn zählt eine Instanz nicht als Anbieter von Sessions (`createProviderRegistry`).
  authStatus: async () => 'signed-out',
  catalogue: {
    listAgents: async () => ({ ok: true, value: [] }),
    listSessions: async () => ({ ok: true, value: [] }),
    metadata: {
      getSessionInfo: nothing,
      renameSession: nothing,
      archiveSession: nothing,
      watchTranscripts: async () => ({
        canReadSingle: async () => false,
        summaryOf: async () => ({}),
        modifiedAt: () => undefined,
        subagentsOf: nothing,
        startedSessionsOf: async () => [],
        launchedFrom: nothing,
        clearedFrom: nothing,
        neighboursOf: () => [],
        historyOf: async () => ({ reason: 'missing' }),
        jobOf: nothing,
        close: () => {}
      }),
      watchJobs: async () => ({ close: () => {} }),
      watchDesktopArchive: async () => ({ isArchived: () => false, close: () => {} }),
      readHostApp: nothing,
      startedSessionId: nothing,
      liveJobAttachId: nothing
    }
  }
}

export const emptyProviders = process.env['MINIMAP_E2E_LEERER_ANBIETER'] === '1' ? [emptyProvider] : []
