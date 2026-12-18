import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Session } from '@src/shared/session'
import { renderHtml } from '../render.testutil'
import SessionFooter from '@src/renderer/src/components/sessions/SessionFooter.vue'
import { session as buildSession } from '@tests/unit/builders'

const session = (extra: Partial<Session> = {}): Session =>
  buildSession({ id: 's1', title: 'Entwurf', status: 'running', location: 'background', ...extra })

describe('SessionFooter', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('zeigt Anbieter, Model, Herkunft und Subagents einer Session, ohne Statuswort', async () => {
    const html = await renderHtml(SessionFooter, {
      sessionId: 's1',
      sessions: [
        session({
          model: 'claude-opus',
          subagents: [{ id: 'a', name: 'Suche', status: 'running' }] as Session['subagents']
        })
      ]
    })
    expect(html).toContain('<footer class="session-footer" role="group" aria-label="Angaben zur Session">')
    expect(html).toMatch(/<span class="provider-icon claude item provider" role="img" aria-label="Claude"/)
    expect(html).toContain('<span class="item model" title="Modell">claude-opus</span>')
    expect(html).toContain('<span class="item origin" title="Läuft im Hintergrund.">Hintergrund</span>')
    expect(html).toContain('<span class="item subagent-count" title="Suche · läuft">1 Subagent</span>')
    expect(html).not.toContain('status-word')
  })

  it('steht schon da, solange die neue Session startet, leer und für Vorleser verborgen', async () => {
    const html = await renderHtml(SessionFooter, { sessions: [] })
    expect(html).toBe('<footer class="session-footer" aria-hidden="true">\n</footer>')
  })

  it('zeigt in der Leseansicht keine Subagents: Sie stehen dort in eigener Zeile', async () => {
    const html = await renderHtml(SessionFooter, {
      sessionId: 's1',
      sessions: [session({ subagents: [{ id: 'a', name: 'Suche', status: 'running' }] as Session['subagents'] })],
      reading: true
    })
    expect(html).not.toContain('subagent-count')
  })
})
