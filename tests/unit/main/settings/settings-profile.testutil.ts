/**
 * Ein Profil auf der Platte mit den Einstellungen, wie die App sie öffnet (app-rahmen/133): `settings.json` hinein, `start`
 * ist ein Start der App. Den Schlüsselbund hält der Test über Starts hinweg.
 */
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { onTestFinished, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonSettingValues } from '@src/main/adapters/app-data/setting-values'
import { jsonSettings } from '@src/main/adapters/app-data/settings'
import { createEventSink } from '@src/main/page/event-sink'
import { localEvents } from '@src/main/page/local-events'
import type { AppData } from '@src/main/ports/app-data'
import type { WindowConnection } from '@src/main/ports/connection'
import type { WorktreeLinks } from '@src/main/ports/project-places'
import { createSecretBox, createSettingsLayer, noWorktrees, openSettings } from '@src/main/settings'
import { coreSettings } from '@src/shared/setting-definitions/core'
import type { PathPlatform } from '@src/shared/path-containment'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { memorySecretStore } from '@tests/fakes/secret-store'

/** Ein Fenster der App: der Besitzer. */
export const ownWindow: WindowConnection = fakePage(1)

export function settingsProfile({
  worktrees = noWorktrees,
  projectFiles = {} as Record<string, string>,
  paths = 'posix' as PathPlatform
}: { worktrees?: WorktreeLinks; projectFiles?: Record<string, string>; paths?: PathPlatform } = {}) {
  // prettier-ignore
  const folder = mkdtempSync(join(tmpdir(), 'minimap-rechte-'))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
  const at = (name: string) => join(folder, name)
  const log = { error: vi.fn(), info: vi.fn(), warn: vi.fn(), debug: vi.fn() }
  const secrets = memorySecretStore()
  const broadcast = vi.fn()
  const published = vi.fn()

  function start(change: (data: AppData) => AppData = (data) => data) {
    const data = change(createAppData(at, log))
    const local = localEvents(vi.fn())
    const sink = createEventSink({ boot: 'test', now: () => 0, outlets: [local, { deliver: published }] })
    const events = { publish: sink.publish, on: local.on }
    const store = jsonSettingValues(data, memoryFiles(projectFiles), paths)
    const layer = createSettingsLayer({ definitions: coreSettings, store, events, log, secrets, worktrees, paths })
    const base = { layer, secrets: createSecretBox(secrets, log), worktrees, paths }
    return { ...openSettings({ store: jsonSettings(data), base, broadcast, log }), layer }
  }

  return {
    at,
    log,
    secrets,
    broadcast,
    published,
    start,
    write: (name: string, content: unknown) =>
      writeFileSync(at(name), typeof content === 'string' ? content : JSON.stringify(content)),
    json: (name: string) => JSON.parse(readFileSync(at(name), 'utf8')) as Record<string, unknown>,
    /** Alle Dateien mit Inhalt, ohne die der Sperren. */
    files: () =>
      Object.fromEntries(
        readdirSync(folder)
          .filter((name) => !name.endsWith('.lock'))
          .map((name) => [name, readFileSync(at(name), 'utf8')])
      )
  }
}
