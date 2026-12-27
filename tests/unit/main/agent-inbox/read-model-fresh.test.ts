import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { inboxWatchRule } from '@src/main/agent-inbox/watch-rule'
import { createInboxReadModel } from '@src/main/agent-inbox'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { ruleKeeps, type WatchEvent } from '@src/main/ports/file-watcher'
import { absolutePath, entryPath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'

const root = absolutePath(join(tmpdir(), 'inbox-frisch'))
const firstId = 'ce5e6404-bd3a-49fd-ae35-140fc9919d6c'
const laterId = '93ea6465-8ee8-498d-a40b-826fcd958a01'
const thread = (id: string, title: string) => `---
schema_version: 1
id: ${id}
title: ${title}
created_at: 2026-12-11T10:00:00Z
created_by: human:owner
participants: [human:owner, agent:reviewer]
---
`
const threadFile = (id: string) => entryPath('.minimap', 'chats', id, 'thread.md')

/**
 * Ein Leser, dessen Wächter schweigt: Er meldet nur „bereit“, keine Änderung, wie ein
 * Wächter, der unter Last hinterherhinkt. `duringList` läuft bei jedem Lesen eines Ordners.
 */
function silentInbox(duringList: (path: string) => void = () => {}) {
  const first = { [threadFile(firstId)]: thread(firstId, 'Erster') }
  let files = memoryFiles(first)
  let changed: ((event: WatchEvent) => void) | undefined
  const disk: Pick<EnvironmentFiles, 'kind' | 'list' | 'readText' | 'checkReference'> = {
    kind: (...args) => files.kind(...args),
    readText: (...args) => files.readText(...args),
    checkReference: (...args) => files.checkReference(...args),
    list: (...args) => {
      duringList(String(args[1]))
      return files.list(...args)
    }
  }
  const model = createInboxReadModel({
    files: disk,
    watcher: {
      watch(_root, _rule, on) {
        changed = on
        on({ kind: 'ready' })
        return { close() {} }
      }
    },
    branchOf: async () => null,
    log: { error: vi.fn() }
  })
  /** Legt den Chat „Projektübergabe“ an, ohne dass der Wächter es meldet. */
  const add = () => {
    files = memoryFiles({ ...first, [threadFile(laterId)]: thread(laterId, 'Projektübergabe') })
  }
  return { model, add, touch: (event: WatchEvent) => changed?.(event) }
}

const titles = (snapshot: { threads: readonly { title: string }[] }) =>
  snapshot.threads.map(({ title }) => title).sort()

describe('Inbox-Leser: der erste Stand einer neuen Seite (suche/03)', () => {
  it('ein Chat, den der Wächter noch nicht gemeldet hat, steht schon im ersten Stand eines neuen Lesers', async () => {
    const { model, add } = silentInbox()
    try {
      // Der Leser lebt schon (wie für Aufmerksamkeit und Zustellung) und hat einen Stand.
      const kept = model.subscribe(root, vi.fn())
      expect(titles(await kept.read())).toEqual(['Erster'])
      add()
      // Die neu geladene Seite meldet sich an und fragt.
      const page = model.subscribe(root, vi.fn())
      expect(titles(await page.read())).toEqual(['Erster', 'Projektübergabe'])
    } finally {
      model.dispose()
    }
  })

  it('verwirft eine Meldung des Wächters den Scan, liest der Leser noch einmal', async () => {
    let interrupt = false
    const inbox = silentInbox((path) => {
      if (!interrupt || path !== '.minimap/chats') return
      interrupt = false
      inbox.touch({ kind: 'touched', path: join(root, '.minimap', 'chats', laterId, 'thread.md') })
    })
    try {
      const kept = inbox.model.subscribe(root, vi.fn())
      await kept.read()
      inbox.add()
      interrupt = true
      const page = inbox.model.subscribe(root, vi.fn())
      expect(titles(await page.read())).toEqual(['Erster', 'Projektübergabe'])
      expect(interrupt).toBe(false)
    } finally {
      inbox.model.dispose()
    }
  })
})

it('meldet Baum und Profilform trotz gleicher Inbox, aber keine anderen Dateien', async () => {
  const { model, touch } = silentInbox()
  try {
    const seen = vi.fn()
    const subscription = model.subscribe(root, seen)
    let previous = await subscription.read()
    seen.mockClear()
    const change = async (...path: string[]) => {
      touch({ kind: 'touched', path: join(root, '.minimap', ...path) })
      return subscription.read()
    }
    await change('chats', firstId, 'tree.json')
    await change('agents', 'test', 'notiz.md')
    expect(seen).not.toHaveBeenCalled()
    for (const path of [['test', 'tree.json'], ['test', 'profile.md'], ['test.md']]) {
      expect(ruleKeeps(inboxWatchRule, ['.minimap', 'agents', ...path])).toBe(true)
      const current = await change('agents', ...path)
      expect(current).toEqual({ ...previous, revision: previous.revision + 1 })
      expect(seen).toHaveBeenCalledExactlyOnceWith(current)
      seen.mockClear()
      previous = current
    }
    await subscription.read()
    expect(seen).not.toHaveBeenCalled()
  } finally {
    model.dispose()
  }
})
