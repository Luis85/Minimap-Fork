/**
 * Codex fragt vor einem MCP-Werkzeug ohne `readOnlyHint` über `mcpServer/elicitation/request` (agenten-zugriff/10). In
 * Minimaps eigenem Chat gilt dafür in jedem Profil dasselbe wie bei Claude: Der eigene Server darf, sein Tor entscheidet.
 */
import { describe, expect, it } from 'vitest'
import { parse } from 'valibot'
import { nativeStart } from '@src/shared/sessions/native-provider'
import { bound, config, open, setup } from './test-server'

const ELICITATION = 'mcpServer/elicitation/request'
const toolCall = {
  threadId: 'thread',
  serverName: 'minimap',
  mode: 'form',
  message: 'Allow open_view?',
  _meta: { codex_approval_kind: 'mcp_tool_call' }
}

async function running(profile: (typeof config)['profile'] = config.profile) {
  const server = setup(true, false, true)
  await server.provider.open(open, server.emit)
  await server.provider.start(
    parse(nativeStart, {
      sessionId: open.sessionId,
      runId: 'one',
      prompt: 'Test',
      references: [],
      config: { ...config, profile }
    })
  )
  const ask = (params: object, id: number) => {
    server.latest().send(ELICITATION, params, id)
    return server.latest().sent.find((sent) => 'id' in sent && sent['id'] === id && !('method' in sent))
  }
  return { ...server, ask }
}

describe('Rückfragen eines MCP-Servers', () => {
  it.each(['read-only', 'approval', 'workspace'] as const)(
    'Profil %s: Minimaps Server darf, mit und ohne Lauf-ID',
    async (profile) => {
      const { ask, events } = await running(profile)
      const count = events.length
      expect(ask({ ...toolCall, turnId: 'turn' }, 71)).toMatchObject({ result: { action: 'accept' } })
      expect(ask({ ...toolCall, turnId: null }, 72)).toMatchObject({ result: { action: 'accept' } })
      expect(ask(toolCall, 73)).toMatchObject({ result: { action: 'accept' } })
      expect(events).toHaveLength(count)
    }
  )

  it('jede andere Rückfrage wird abgelehnt, und der Lauf geht weiter', async () => {
    const { ask, latest, events } = await running()
    expect(ask({ ...toolCall, serverName: 'fremd' }, 71)).toMatchObject({ result: { action: 'decline' } })
    expect(ask({ ...toolCall, _meta: null }, 72)).toMatchObject({ result: { action: 'decline' } })
    latest().send('turn/completed', { ...bound, turn: { id: 'turn', status: 'completed' } })
    expect(events.at(-1)).toMatchObject({ kind: 'completed' })
  })

  it('ein fremder Faden oder Lauf bekommt keine Zusage', async () => {
    const { ask } = await running()
    expect(ask({ ...toolCall, threadId: 'anderer' }, 71)).not.toHaveProperty('result')
    expect(ask({ ...toolCall, turnId: 'anderer' }, 72)).not.toHaveProperty('result')
  })
})
