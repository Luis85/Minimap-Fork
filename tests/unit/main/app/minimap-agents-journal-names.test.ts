/** Der Name eines Journals der Minimap-Agenten: aus dem Geheimnis des Rechners, nie aus einem neuen, wenn es nur gerade fehlt. */
import { describe, expect, it, vi } from 'vitest'
import { journalNames } from '@src/main/app/minimap-agents-parts'
import type { McpTokenFile } from '@src/main/ports/mcp-endpoint'
import { absolutePath } from '@src/shared/brands'
import { memoryTokenFile } from '@tests/fakes/mcp-endpoint'

const root = absolutePath('/projects/demo')

describe('Namen der Journale', () => {
  const silent = { error: () => undefined }

  it('hängen am Geheimnis des Rechners, am Ordner und am Agenten', async () => {
    const key = memoryTokenFile()
    const name = await journalNames(key, silent)(root, 'assistant')
    expect(name).toMatch(/^[0-9a-f]{32}$/)
    expect(await journalNames(key, silent)(root, 'assistant')).toBe(name)
    expect(await journalNames(key, silent)(root, 'helper')).not.toBe(name)
    expect(await journalNames(memoryTokenFile(), silent)(root, 'assistant')).not.toBe(name)
  })

  it('gibt es nicht, wenn sich das Geheimnis nicht speichern lässt', async () => {
    const key = memoryTokenFile()
    key.failWrites = true
    expect(await journalNames(key, silent)(root, 'assistant')).toBeUndefined()
  })
  // AGENT-12: Ein neues Geheimnis gäbe allen Journalen einen neuen Namen, und begonnene Gedanken liefen noch einmal.
  it('lässt ein nicht lesbares Geheimnis stehen, nennt den Grund und nimmt es, sobald es sich lesen lässt', async () => {
    const key = memoryTokenFile('a'.repeat(64))
    const log = { error: vi.fn() }
    const names = journalNames(key, log)
    const before = await journalNames(key, silent)(root, 'assistant')

    key.failReads = true
    for (let attempt = 0; attempt < 2; attempt++) expect(await names(root, 'assistant')).toBeUndefined()
    expect(key.writes).toEqual([])
    // Derselbe Grund steht einmal im Protokoll, nicht mit jedem Versuch.
    expect(log.error.mock.calls).toEqual([['agents.journal-key', 'unreadable']])

    key.failReads = false
    expect(await names(root, 'assistant')).toBe(before)
    expect(key.writes).toEqual([])
  })

  it('nennt im Protokoll den Fehlercode, wenn sich ein neues nicht schreiben lässt', async () => {
    const key = memoryTokenFile()
    key.failWrites = true
    const log = { error: vi.fn() }
    expect(await journalNames(key, log)(root, 'assistant')).toBeUndefined()
    expect(log.error.mock.calls).toEqual([['agents.journal-key', 'write-failed (ENOSPC)']])
  })

  it('nennt einen neuen Fehlercode, auch wenn der Grund gleich bleibt, und denselben nur einmal', async () => {
    const codes = ['ENOSPC', 'ENOSPC', 'EACCES']
    const key: McpTokenFile = {
      read: async () => undefined,
      write: async () => ({ reason: 'write-failed', code: codes.shift()! })
    }
    const log = { error: vi.fn() }
    const names = journalNames(key, log)
    for (let attempt = 0; attempt < 3; attempt++) await names(root, 'assistant')
    expect(log.error.mock.calls).toEqual([
      ['agents.journal-key', 'write-failed (ENOSPC)'],
      ['agents.journal-key', 'write-failed (EACCES)']
    ])
  })

  it.each([
    ['zu kurz', 'x'],
    ['leer', ''],
    ['kein Hex', 'g'.repeat(64)],
    ['zu lang', 'a'.repeat(65)]
  ])('nimmt ein beschädigtes Geheimnis nicht und ersetzt es nicht: %s', async (_name, content) => {
    const key = memoryTokenFile(content)
    const log = { error: vi.fn() }
    expect(await journalNames(key, log)(root, 'assistant')).toBeUndefined()
    expect(key.content).toBe(content)
    expect(log.error.mock.calls).toEqual([['agents.journal-key', 'malformed']])
  })
})
