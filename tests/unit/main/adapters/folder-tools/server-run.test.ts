/** Der MCP-Server „folder“ über seine Zeilen (agent-inbox/17): Liste, Antworten, Bilder und Gründe. */
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { runFolderToolsServer } from '@src/main/adapters/folder-tools/server-run'
import type { ToolListing, ToolRegistry, ToolStep } from '@src/main/ports/local-tools'
import { FOLDER_SERVER_VARIABLE } from '@src/shared/mcp/folder-server'

let folder: string
beforeAll(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-folder-server-')))
})
afterAll(() => rm(folder, { recursive: true, force: true }))

const listing = (name: string, approval: ToolListing['approval']): ToolListing => ({
  name,
  description: name,
  inputSchema: { type: 'object' },
  source: 'own',
  approval
})
const steps: Record<string, ToolStep> = {
  read_file: { kind: 'result', result: { text: '1\teins' } },
  grep: { kind: 'result', result: { reason: 'outside' } },
  view_image: { kind: 'result', result: { text: 'a.png', images: [{ mimeType: 'image/png', data: 'AAAA' }] } },
  write_file: { kind: 'approval', preview: undefined, apply: () => Promise.reject(new Error('nie')) }
}

async function served(env: Record<string, string>, ...calls: { method: string; params?: object }[]) {
  const seen: string[] = []
  const registry: ToolRegistry = {
    list: () => [listing('read_file', 'none'), listing('write_file', 'required')],
    call: async (name, _input, context) => {
      seen.push(context.folder)
      return steps[name]!
    }
  }
  const stdin = new PassThrough()
  const lines: string[] = []
  const done = runFolderToolsServer({ env, stdin, write: (text) => void lines.push(text) }, registry)
  calls.forEach((message, id) => stdin.write(JSON.stringify({ jsonrpc: '2.0', id, ...message }) + '\n'))
  stdin.end()
  await done
  return { seen, answers: lines.map((line) => JSON.parse(line).result) }
}
const tool = (name: string) => ({ method: 'tools/call', params: { name, arguments: {} } })

it('nennt nur Werkzeuge ohne Freigabe und führt sie im gesetzten Ordner aus', async () => {
  const { answers, seen } = await served(
    { [FOLDER_SERVER_VARIABLE]: folder },
    { method: 'tools/list' },
    tool('read_file')
  )
  expect(answers[0].tools).toEqual([
    {
      name: 'read_file',
      description: 'read_file',
      inputSchema: { type: 'object' },
      annotations: { readOnlyHint: true, openWorldHint: false }
    }
  ])
  expect(answers[1]).toEqual({ content: [{ type: 'text', text: '1\teins' }] })
  expect(seen).toEqual([folder])
})

it('nennt den Grund als Satz und für den Client als Wert', async () => {
  const { answers } = await served({ [FOLDER_SERVER_VARIABLE]: folder }, tool('grep'), tool('write_file'))
  expect(answers[0]).toMatchObject({ isError: true, structuredContent: { reason: 'outside' } })
  expect(answers[0].content[0].text).toMatch(/^Error: /)
  expect(answers[1]).toMatchObject({ isError: true, structuredContent: { reason: 'denied' } })
})

it('gibt ein Bild als Bild weiter', async () => {
  const { answers } = await served({ [FOLDER_SERVER_VARIABLE]: folder }, tool('view_image'))
  expect(answers[0].content).toEqual([
    { type: 'text', text: 'a.png' },
    { type: 'image', mimeType: 'image/png', data: 'AAAA' }
  ])
})

it.each([{}, { [FOLDER_SERVER_VARIABLE]: join(tmpdir(), 'gibt-es-nicht-4711') }])(
  'antwortet ohne lesbaren Ordner nicht (%o)',
  async (env) => {
    expect((await served(env, { method: 'initialize' })).answers).toEqual([])
  }
)
