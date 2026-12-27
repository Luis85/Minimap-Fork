import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { mcpServer, mcpServerInput, mcpServerList, mergedServers } from '@src/shared/local-agent/mcp-servers'

const http = (name: string, url = 'http://127.0.0.1:3000/mcp') => ({ name, transport: { type: 'http' as const, url } })
const stdio = (name: string) => ({ name, transport: { type: 'stdio' as const, command: 'node', args: ['s.js'] } })

describe('MCP-Server aus Minimaps Einstellungen (ollama-integration/11, G12)', () => {
  it('nimmt stdio mit Befehl und Argumenten und HTTP mit http oder https an', () => {
    expect(v.is(mcpServer, stdio('files'))).toBe(true)
    expect(v.is(mcpServer, http('docs', 'https://example.org/mcp'))).toBe(true)
    expect(v.is(mcpServer, { ...stdio('files'), transport: { type: 'stdio', command: '', args: [] } })).toBe(false)
    expect(v.is(mcpServer, http('docs', 'file:///etc/passwd'))).toBe(false)
    expect(v.is(mcpServer, http('docs', 'kein url'))).toBe(false)
  })

  it('erlaubt nur Namen aus Buchstaben, Ziffern, - und _, damit Werkzeugnamen gültig bleiben', () => {
    expect(v.is(mcpServer, http('my-docs_2'))).toBe(true)
    for (const name of ['', 'mit leer', 'a/b', 'a__b', 'x'.repeat(33)])
      expect(v.is(mcpServer, http(name)), name).toBe(false)
  })

  it('nimmt die eigenen Server vor denen für alle Ordner; ein Name gilt einmal, der erste zählt', () => {
    expect(mergedServers([stdio('docs')], [http('docs'), stdio('files')])).toEqual([stdio('docs'), stdio('files')])
    expect(mergedServers([], [http('a'), stdio('a')])).toEqual([http('a')])
  })

  it('lässt in Einstellung und Fenster nur Verweise zu, vom Formular auch neue Werte (app-rahmen/133)', () => {
    const withEnv = (env: unknown) => ({ name: 'a', transport: { type: 'stdio', command: 'node', args: [], env } })
    const ref = { secret: '0b0e7a3c-6f0e-4d0b-9f43-2f6f1c1f0a11' }
    expect(v.is(mcpServerList, [withEnv({ KEY: ref })])).toBe(true)
    expect(v.is(mcpServerList, [withEnv({ KEY: 'geheim' })])).toBe(false)
    expect(v.is(mcpServerInput, withEnv({ KEY: ref, NEU: 'geheim' }))).toBe(true)
  })
})
