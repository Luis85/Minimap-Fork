/** `core.status` im Katalog und in beiden Gesichtern (agenten-zugriff/34): abgeleitet, nichts von Hand. */
import { describe, expect, it } from 'vitest'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { cliCommands, cliHelp, cliWordsOf, parseCli } from '@src/shared/agent-api/cli-face'
import { agentApiTools } from '@src/shared/agent-api/mcp-face'
import { coreStatus } from '@src/shared/agent-api/operations/see-how-the-core-is'

describe('core.status (agenten-zugriff/34)', () => {
  it('ist eine Operation des Kerns, liest nur und verlangt „Sehen“', () => {
    expect(AGENT_OPERATIONS).toContain(coreStatus)
    expect(coreStatus).toMatchObject({ id: 'core.status', access: 'see', effect: 'read', reasons: {} })
    expect(Object.keys(coreStatus.output.entries)).toEqual([
      'appVersion',
      'apiVersion',
      'window',
      'access',
      'environments'
    ])
  })

  it('steht als Werkzeug core_status in tools/list, nur lesend, mit den Feldern im Ausgabeschema', () => {
    const tool = agentApiTools(AGENT_OPERATIONS).find(({ name }) => name === 'core_status')
    expect(tool).toMatchObject({ description: coreStatus.description, annotations: { readOnlyHint: true } })
    const schema = JSON.stringify(tool?.outputSchema)
    for (const part of ['"appVersion"', '"apiVersion"', '["open","none"]', '["view","see","control"]'])
      expect(schema).toContain(part)
  })

  it('minimap core status --help zeigt den Befehl ohne eigene Flags', () => {
    const asked = parseCli(AGENT_OPERATIONS, ['core', 'status', '--help'])
    const command = cliCommands(AGENT_OPERATIONS).find(({ operation }) => operation === coreStatus)
    expect(asked).toEqual({ kind: 'help', command })
    const help = cliHelp(AGENT_OPERATIONS, cliWordsOf('de'), command)
    expect(help.split('\n')[0]).toBe('Aufruf: minimap core status')
    expect(help).toContain(coreStatus.description)
  })
})
