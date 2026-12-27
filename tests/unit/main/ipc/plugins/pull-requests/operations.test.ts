/**
 * Die Operationen `pull-requests.*` am echten Haupt-Teil der Erweiterung (git/14): mit ihrem Schalter genannt und rufbar
 * oder `extension-off`, und das Fenster mit seinen alten Kennungen und Antwortformen durch dasselbe Tor.
 */
import { describe, expect, it, vi } from 'vitest'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { pullRequestOperations } from '@src/shared/plugins/pull-requests/operations'
import { codex } from '@tests/support/agent-api-example'
import { BASE, HEAD, recorded } from '@tests/support/pull-request-operations'
import { RUN } from '@tests/support/pull-request-world'
import { root, setUp } from './plugin-harness'

const IDS = pullRequestOperations.map(({ id }) => id)
const caller = { ...codex, environment: root }

describe('beigetragen von der Kern-Erweiterung pull-requests', () => {
  it('an: alle sieben sind genannt; abgeschaltet fehlt jede, und ein Aufruf antwortet extension-off', async () => {
    const { gate, settings } = setUp()
    const listed = () => gate.available(caller).map(({ id }) => id)
    const ask = () => gate.answer({ operation: 'pull-requests.list', caller, input: {} })
    expect(IDS).toHaveLength(7)
    expect(listed()).toEqual(IDS)
    expect(await ask()).toMatchObject({ ok: true, value: { items: [], syncedAt: null } })
    settings.set('pluginSwitches', { 'pull-requests': 'off' })
    expect(listed()).toEqual([])
    expect(await ask()).toEqual({ reason: 'extension-off' })
    settings.set('pluginSwitches', {})
    expect(listed()).toEqual(IDS)
    expect(await ask()).toMatchObject({ ok: true })
  })
})

describe('das Fenster behält Kennung und Antwortform', () => {
  const inspection = { head: HEAD, base: BASE, diff: '', dirty: false, commits: [], checks: [], comments: [] }

  const platform = {
    ...{ kind: 'github' as const, repository: 'org/demo', number: 1, url: '', draft: false },
    ...{ head: HEAD, labels: [], author: 'Ada' }
  }
  function opened() {
    const { pullRequestGit: remote, ...all } = setUp([], {
      ...recorded('pr-eins', { platform }).file,
      ...recorded('pr-zwei', { platform: { ...platform, number: 2 } }).file
    })
    return { ...all, remote }
  }

  it('list, inspect und claim antworten mit value', async () => {
    const { route, page, remote } = opened()
    remote.inspect = vi.fn(async () => ({ value: inspection }))
    expect(await route.call(pullRequests.list, undefined, page)).toMatchObject({
      value: { items: [{ id: 'pr-eins' }, { id: 'pr-zwei' }] }
    })
    expect(await route.call(pullRequests.inspect, { id: 'pr-eins', call: 1 }, page)).toMatchObject({
      value: { head: HEAD }
    })
    expect(await route.call(pullRequests.inspect, { id: 'weg' }, page)).toEqual({ reason: 'missing' })
    expect(await route.call(pullRequests.claim, { repository: 'org/demo', number: 1 }, page)).toEqual({ value: null })
  })

  it('workflows fragt je op seine Operation und behält kind; rerun geht weiter an GitHub', async () => {
    const { route, page, remote } = opened()
    const workflows = vi.fn<NonNullable<PullRequestGit['workflows']>>(async (_root, { op }) => {
      if (op === 'list') return { value: { kind: 'runs', runs: [RUN], more: true } }
      return op === 'logs'
        ? { value: { kind: 'logs', text: 'Bau rot', truncated: false } }
        : { value: { kind: 'queued' } }
    })
    remote.workflows = workflows
    const target = { pr: 'pr-eins', repository: 'org/demo', number: 1, head: HEAD, login: 'Ada' }
    const run = { ...target, run: 71, attempt: 2 }
    const ask = (input: Parameters<typeof route.call<typeof pullRequests.workflows>>[1]) =>
      route.call(pullRequests.workflows, input, page)
    expect(await ask({ ...target, op: 'list' })).toEqual({ value: { kind: 'runs', runs: [RUN], more: true } })
    expect(await ask({ ...run, op: 'logs' })).toEqual({ value: { kind: 'logs', text: 'Bau rot', truncated: false } })
    expect(await ask({ ...run, op: 'rerun' })).toEqual({ value: { kind: 'queued' } })
    const { pr: _pr, ...sent } = run
    expect(workflows.mock.calls.map(([, input]) => input)).toEqual([
      { op: 'list', repository: 'org/demo', number: 1, head: HEAD, login: 'Ada' },
      { ...sent, op: 'logs' },
      { ...sent, op: 'rerun' }
    ])
  })

  it('cancel beendet nur den Abruf unter dieser Nummer', async () => {
    const { route, page, remote } = opened()
    const signals: (AbortSignal | undefined)[] = []
    let go = () => {}
    const waiting = new Promise<void>((resolve) => (go = resolve))
    remote.inspect = async (_root, _pr, signal) => {
      signals.push(signal)
      await Promise.race([waiting, new Promise<void>((stop) => signal?.addEventListener('abort', () => stop()))])
      return { value: inspection }
    }
    const [first, second] = ['pr-eins', 'pr-zwei'].map((id, index) =>
      route.call(pullRequests.inspect, { id, call: index + 1 }, page)
    )
    await vi.waitFor(() => expect(signals).toHaveLength(2))
    await route.call(pullRequests.cancel, { read: 'inspect', call: 1 }, page)
    expect(await first).toEqual({ reason: 'cancelled' })
    expect(signals.map((signal) => signal?.aborted)).toEqual([true, false])
    go()
    expect(await second).toMatchObject({ value: { head: HEAD } })
  })
})
