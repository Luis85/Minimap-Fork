import { describe, expect, it } from 'vitest'
import { draftOf, emptyDraft, serverOf, serverSummary, isTaken } from '@src/renderer/src/settings/ollama-servers'
import type { StoredMcpServer } from '@src/shared/local-agent/mcp-servers'

const docs: StoredMcpServer = { name: 'docs', transport: { type: 'http', url: 'http://127.0.0.1:3000/mcp' } }
const token = { secret: '0b0e7a3c-6f0e-4d0b-9f43-2f6f1c1f0a11' }
const files: StoredMcpServer = {
  name: 'files',
  transport: { type: 'stdio', command: 'npx', args: ['-y', 'server-files', '.'], env: { TOKEN: token } }
}

describe('MCP-Server im Eintrag Ollama (ollama-integration/11)', () => {
  it('macht aus einem Server einen Entwurf und zurück, Argumente und Variablen je Zeile', () => {
    expect(draftOf(files, 'all')).toEqual({
      name: 'files',
      scope: 'all',
      type: 'stdio',
      command: 'npx',
      args: '-y\nserver-files\n.',
      env: 'TOKEN',
      kept: { TOKEN: token },
      url: ''
    })
    expect(serverOf(draftOf(files, 'all'))).toEqual({ value: files })
    expect(serverOf(draftOf(docs, 'folder'))).toEqual({ value: docs })
  })

  it('zeigt von einer Variable nur den Namen, behält ihren Wert und nimmt mit `=` einen neuen (app-rahmen/133)', () => {
    const envIn = (env: string) => {
      const read = serverOf({ ...draftOf(files, 'all'), env })
      return 'value' in read && read.value.transport.type === 'stdio' ? read.value.transport.env : read
    }
    expect(envIn(' TOKEN \nNEU=a=b')).toEqual({ TOKEN: token, NEU: 'a=b' })
    expect(envIn('TOKEN=neu')).toEqual({ TOKEN: 'neu' })
    expect(envIn('FREMD')).toEqual({ reason: 'invalid', field: 'env' })
  })

  it('lässt leere Zeilen weg und ohne Variablen kein env', () => {
    const draft = { ...emptyDraft('all'), name: 'x', command: 'node', args: 'a\n\n  b  \n', env: '\n' }
    expect(serverOf(draft)).toEqual({
      value: { name: 'x', transport: { type: 'stdio', command: 'node', args: ['a', '  b  '] } }
    })
  })

  it('weist einen ungültigen Entwurf mit Grund und dem falschen Feld ab', () => {
    const invalid = (field: string) => ({ reason: 'invalid', field })
    expect(serverOf({ ...emptyDraft('all'), name: 'x' })).toEqual(invalid('command'))
    expect(serverOf({ ...emptyDraft('all'), name: 'mit leer', command: 'node' })).toEqual(invalid('name'))
    expect(serverOf({ ...emptyDraft('all'), name: 'x', command: 'node', env: 'OHNE_WERT' })).toEqual(invalid('env'))
    expect(serverOf({ ...emptyDraft('all'), name: 'x', command: 'node', env: '1A=b' })).toEqual(invalid('env'))
    expect(serverOf({ ...emptyDraft('all'), name: 'x', command: 'node', args: 'a'.repeat(5000) })).toEqual(
      invalid('args')
    )
    expect(serverOf({ ...emptyDraft('all'), name: 'x', type: 'http', url: 'ftp://a' })).toEqual(invalid('url'))
  })

  it('kennt einen vergebenen Namen, außer am Server, den er ersetzt', () => {
    expect(isTaken([docs, files], 'docs')).toBe(true)
    expect(isTaken([docs, files], 'docs', 'files')).toBe(true)
    expect(isTaken([docs, files], 'docs', 'docs')).toBe(false)
    expect(isTaken([docs], 'files')).toBe(false)
  })

  it('fasst einen Server in einer Zeile zusammen', () => {
    expect(serverSummary(files)).toBe('npx -y server-files .')
    expect(serverSummary(docs)).toBe('http://127.0.0.1:3000/mcp')
  })
})
