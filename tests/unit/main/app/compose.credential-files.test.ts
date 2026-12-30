/**
 * Die Liste „Dateien mit Zugangsdaten“ in der laufenden App (agenten-zugriff/73): Die Regel des Datenordners nimmt sie aus
 * den Einstellungen. Ein Muster, das sich nicht speichern ließ und das Fenster schon zeigt, sperrt darum auch.
 */
import { expect, it, vi } from 'vitest'
import { compose } from '@src/main/app/compose'
import { createAppData } from '@src/main/adapters/app-data'
import { extensionSettingValues, jsonSettingValues } from '@src/main/adapters/app-data/setting-values'
import { settingsLayerOver } from '@src/main/app/settings-layer-parts'
import type { DataFolder } from '@src/main/ports/data-folder'
import type { OpenedSettings } from '@src/main/settings'
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import { memoryFiles } from '@tests/fakes/memory-files'
import { memorySecretStore } from '@tests/fakes/secret-store'
import { ownWindow } from '@tests/unit/main/settings/settings-profile.testutil'
import { fakeShell, parts, useComposeFolder } from './compose-fakes'

useComposeFolder()

const built = vi.hoisted(() => ({ rule: undefined as DataFolder | undefined }))
vi.mock('@src/main/app/data-folder-parts', async (original) => {
  const real = await original<typeof import('@src/main/app/data-folder-parts')>()
  const withDataFolder: typeof real.withDataFolder = (...given) => {
    const known = real.withDataFolder(...given)
    built.rule = known.files.dataFolder
    return known
  }
  return { ...real, withDataFolder }
})

it('sperrt nach einem Muster, das sich nicht speichern ließ, ab der nächsten Frage', () => {
  const given = parts()
  let settings: (() => OpenedSettings) | undefined
  const app = compose(
    {
      ...given,
      settingsLayer: settingsLayerOver((file, log, paths) => {
        const data = createAppData(file, log)
        const store = { ...jsonSettingValues(data, memoryFiles({}), paths), write: () => ({ reason: 'io' as const }) }
        return { store, extensions: extensionSettingValues(data, store), secrets: memorySecretStore() }
      }),
      logged: (...args) => {
        settings = args[3] as typeof settings
        return given.logged()
      }
    },
    fakeShell().shell
  )
  try {
    const isShut = (path: string) => built.rule!.credentialNames({ kind: 'external' })(path)
    expect(isShut('tresor.kdbx')).toBe(false)
    const value = { ...CREDENTIAL_FILES, patterns: [...CREDENTIAL_FILES.patterns, '*.kdbx'] }
    settings!().fromWindow({ key: 'credentialFiles', value } as never, ownWindow, undefined)
    expect(settings!().get('credentialFiles').patterns).toContain('*.kdbx')
    expect(isShut('tresor.kdbx')).toBe(true)
  } finally {
    app.dispose()
  }
})
