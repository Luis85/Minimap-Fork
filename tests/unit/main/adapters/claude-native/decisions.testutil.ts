/** Ein Projektordner und eine Verbindung der Entscheidungen von Claude, für die Tests von `decisions.ts`. */
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { parse } from 'valibot'
import { decisions } from '@src/main/adapters/claude-native/decisions'
import { pathPlatformFor } from '@src/shared/path-containment'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import type { PromptTextId } from '@src/shared/prompts/texts/ids'
import { providerAnswer, nativeStart } from '@src/shared/sessions/native-provider'

type Update = Parameters<Parameters<typeof decisions>[1]>[0]
type Card = Extract<Update, { kind: 'requested' }>['request']
const run = { sessionId: 'a502d1e5-f2ec-4d09-9f67-ee0db2f8f028', runId: 'run' }
export const requestId = 'request'
export const actionId = 'action'
export const writeFileInput = { file_path: 'bericht.md', content: 'Erste Zeile\nZweite Zeile' }
export const single = {
  question: 'Welches Format?',
  options: [{ label: 'Text', description: 'Ohne Formatierung' }, { label: 'Markdown' }]
}
export const cancel = { type: 'control_cancel_request', request_id: requestId }
export let root: string
export let cwd: string

beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'minimap-entscheidungen-')))
  cwd = join(root, 'Projekt mit Umlaut ä')
  await mkdir(cwd)
})
afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

export function request(name: string, input: unknown, id = requestId, action = actionId) {
  return {
    type: 'control_request',
    request_id: id,
    request: { subtype: 'can_use_tool', tool_use_id: action, tool_name: name, input }
  }
}

export function answer(card: Card, decision: 'approve' | 'deny' | 'reply', text?: string) {
  const { requestId, actionId, subject } = card
  return parse(providerAnswer, {
    ...run,
    requestId,
    actionId,
    subject,
    decision,
    ...(text === undefined ? {} : { text })
  })
}

export function setup(profile = 'approval', shell = false) {
  const input = parse(nativeStart, {
    ...run,
    config: { cwd, model: 'sonnet', effort: null, profile, ...(shell ? { shell: true } : {}) },
    references: [],
    prompt: 'Prüfen'
  })
  const updates: Update[] = []
  const stop = vi.fn()
  const write = vi.fn((_line: string | null) => true)
  const channel = decisions(input, (change) => updates.push(change), stop, pathPlatformFor(process.platform))
  channel.onInput(write)
  function card() {
    const change = updates.at(-1)
    if (change?.kind !== 'requested') throw Error('Anfrage fehlt')
    return change.request
  }
  function response() {
    const line = write.mock.calls.at(-1)?.[0]
    if (!line) throw Error('Antwort fehlt')
    expect(line.split('\n')).toEqual([line.trimEnd(), ''])
    const value: unknown = JSON.parse(line)
    return value
  }
  return { ...channel, stop, write, updates, card, response }
}

export function allowed(updatedInput: object) {
  return {
    type: 'control_response',
    response: { subtype: 'success', request_id: requestId, response: { behavior: 'allow', updatedInput } }
  }
}
export const denied = {
  type: 'control_response',
  response: { subtype: 'success', request_id: requestId, response: { behavior: 'deny', message: expect.any(String) } }
}
export const reasonFor = (id: PromptTextId) => ({
  ...denied,
  response: { ...denied.response, response: { behavior: 'deny', message: catalogueTexts('en')(id) } }
})
