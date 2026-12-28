/** Welche Freigabe ein Aufrufer im Verlauf mit Einzelheiten sieht (agent-harness/12, E278). */
import { noCredentials } from '@tests/fakes/no-credentials'
import { describe, expect, it, vi } from 'vitest'
import { visibleRequest } from '@src/main/agent-api/sessions/approval'
import { absolutePath } from '@src/shared/brands'
import { codex } from './access-register.testutil'

const U = absolutePath('/projekt')
type Request = Parameters<typeof visibleRequest>[3]
const request = (subject: string, more: object = {}) => ({ kind: 'file', subject, ...more }) as Request
const external = { ...codex(U), environment: U }
const owner = { kind: 'owner' as const, environment: U }

describe('Freigaben mit einer Datei', () => {
  const closed = vi.fn(async (path: string) => path.startsWith('/daten'))
  const files = { dataFolder: { ...noCredentials, closed } } as unknown as Parameters<typeof visibleRequest>[1]
  const visible = (subject: string, more?: object) => visibleRequest(external, files, U, request(subject, more))

  it('eine Datei mit Zugangsdaten bleibt samt ihrer Änderung im Fenster (agenten-zugriff/73)', async () => {
    const credentials = async (path: string) => path === '/projekt/.env'
    const listed = { dataFolder: { ...noCredentials, closed, credentials } } as unknown as typeof files
    expect(await visibleRequest(external, listed, U, request('.env'))).toBe(false)
    expect(await visibleRequest(external, listed, U, request('src/a.ts'))).toBe(true)
    expect(await visibleRequest(owner, listed, U, request('.env'))).toBe(true)
  })

  it('relativ und absolut gefragt; aus dem Datenordner bleibt sie zu', async () => {
    expect(await visible('src/a.ts')).toBe(true)
    expect(closed).toHaveBeenCalledWith('/projekt/src/a.ts', external)
    expect(await visible('/daten/whiteboards/a.md')).toBe(false)
  })

  it.each(['a.ts\nb.ts', 'a.ts\r\nb.ts', 'alt.ts → neu.ts'])(
    'kein prüfbarer Einzelpfad bleibt im Fenster: %j',
    async (subject) => {
      expect(await visible(subject)).toBe(false)
      expect(await visibleRequest(owner, files, U, request(subject))).toBe(true)
    }
  )

  it('eine Änderung an einer anderen Freigabe zählt wie eine Datei, eine Frage ohne Datei nicht', async () => {
    expect(await visible('/daten/a', { kind: 'tool', change: { operation: 'edit', preview: '' } })).toBe(false)
    expect(await visible('Weiter?', { kind: 'question' })).toBe(true)
  })

  it('ohne die Regel bleibt sie zu, außer für den Besitzer', async () => {
    expect(await visibleRequest(external, undefined, U, request('a.ts'))).toBe(false)
    expect(await visibleRequest(owner, undefined, U, request('a.ts'))).toBe(true)
  })
})
