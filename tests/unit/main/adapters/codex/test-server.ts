import { vi } from 'vitest'
import * as v from 'valibot'
import { nativeOpen } from '@src/shared/sessions/native-provider'
import { nativeEvent, type NativeEvent } from '@src/shared/sessions/native-session'
import { createCodex } from '@src/main/adapters/codex/provider'
import type { Pipe } from '@src/main/adapters/codex/process'
import { asObject } from '@src/shared/util/as-object'
export const open = v.parse(nativeOpen, {
  sessionId: '9619764f-f1d9-4cd7-b875-572bc7b69a48',
  accountId: 'one',
  cwd: 'C:/code'
})
export const config = { cwd: open.cwd, model: 'gpt-6.2-sol', profile: 'read-only', effort: 'low' }
function fixture(images: boolean) {
  const sent: Record<string, unknown>[] = []
  let notify!: (line: string) => void
  let end!: () => void
  const send = (method: string, params: unknown, id?: number) => notify(JSON.stringify({ method, params, id }))
  const pipe: Pipe = {
    close: vi.fn(),
    listen(line, finish) {
      notify = line
      end = finish
    },
    send(line) {
      const data = asObject(JSON.parse(line))
      sent.push(data)
      if (!data['id'] || !data['method']) return
      let result: unknown = {}
      if (data['method'] === 'thread/list')
        result = {
          data: [{ id: 'ext', cwd: open.cwd, name: 'Beispiel', modelProvider: 'openai_chatgpt_plan' }],
          nextCursor: null
        }
      if (data['method'] === 'model/list')
        result = {
          data: [
            {
              model: config.model,
              inputModalities: images ? ['text', 'image'] : ['text'],
              defaultReasoningEffort: 'low',
              supportedReasoningEfforts: [{ reasoningEffort: 'low' }]
            }
          ]
        }
      if (data['method'] === 'skills/list')
        result = {
          data: [
            {
              cwd: open.cwd,
              skills: [
                { name: 'example', enabled: true, path: 'C:/code/.agents/skills/example/SKILL.md' },
                { name: 'other', enabled: false, path: 'C:/code/.agents/skills/other/SKILL.md' }
              ]
            }
          ]
        }
      if (data['method'] === 'thread/start' || data['method'] === 'thread/resume')
        result = { thread: { id: 'thread', modelProvider: 'openai_chatgpt_plan' } }
      if (data['method'] === 'turn/start') result = { turn: { id: 'turn' } }
      notify(JSON.stringify({ id: data['id'], result }))
    }
  }
  return { pipe, sent, send, end: () => end() }
}
export const bound = { threadId: 'thread', turnId: 'turn' }
export function setup(
  approval = false,
  images = false,
  workspace = false,
  isolatedProfile?: (account: string, token: string) => Promise<boolean>
) {
  const instances: ReturnType<typeof fixture>[] = []
  const events: NativeEvent[] = []
  const emit = (event: NativeEvent) => events.push(v.parse(nativeEvent, event))
  let token = 'opaque'
  const models = vi.fn(async () => ({ value: [config.model] }))
  const current = async () => ({ token, account: 'one' })
  const connect = vi.fn(async () => {
    const server = fixture(images)
    instances.push(server)
    return server.pipe
  })
  const provider = createCodex({
    ...(isolatedProfile && { isolatedProfile }),
    access: {
      current,
      signIn: current,
      cancel: vi.fn(),
      signingIn: () => false,
      signOut: async () => ({ reason: 'signed-out' })
    },
    server: async () => ({ version: '0.175.0', connect, workspace }),
    version: 'version',
    models,
    approval
  })
  return {
    provider,
    connect,
    models,
    events,
    emit,
    latest: () => instances.at(-1)!,
    rotate: () => {
      token = 'new'
    }
  }
}
