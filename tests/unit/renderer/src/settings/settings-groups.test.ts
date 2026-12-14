import { describe, expect, it } from 'vitest'
import {
  isSettingsGroup,
  outlineRows,
  SETTINGS_GROUPS,
  settingsGroupId,
  visibleGroup
} from '@src/renderer/src/settings/settings-groups'

describe('Gruppen der Seite Einstellungen (app-rahmen/75)', () => {
  it('stehen in der Reihenfolge Allgemein, Dokumente, Anbieter, Dieser Ordner, je mit fester ID', () => {
    expect(SETTINGS_GROUPS).toEqual(['general', 'documents', 'providers', 'folder'])
    expect(settingsGroupId('documents')).toBe('settings-documents')
    expect(isSettingsGroup('folder')).toBe(true)
    expect(isSettingsGroup('sidebarTabs')).toBe(false)
  })

  it('sichtbar ist die letzte Gruppe, die über der Linie beginnt; ganz unten die letzte', () => {
    const tops = [
      { group: 'general', top: -400 },
      { group: 'documents', top: 50 },
      { group: 'folder', top: 600 }
    ] as const
    expect(visibleGroup(tops, 200, false)).toBe('documents')
    expect(visibleGroup(tops, 20, false)).toBe('general')
    expect(visibleGroup([{ group: 'documents', top: 300 }], 200, false)).toBe('documents')
    expect(visibleGroup(tops, 200, true)).toBe('folder')
    expect(visibleGroup([], 200, false)).toBeUndefined()
  })

  it('die Gliederung hat je Gruppe eine Zeile, die sichtbare ist markiert', () => {
    const names = { general: 'Allgemein', documents: 'Dokumente', providers: 'Anbieter', folder: 'Dieser Ordner' }
    expect(outlineRows(names, 'documents')).toEqual([
      { key: 'general', title: 'Allgemein', current: false },
      { key: 'documents', title: 'Dokumente', current: true },
      { key: 'providers', title: 'Anbieter', current: false },
      { key: 'folder', title: 'Dieser Ordner', current: false }
    ])
  })
})
