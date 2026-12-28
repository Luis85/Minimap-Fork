import { describe, expect, it } from 'vitest'
import { messagesFor } from '@src/shared/i18n'
import { updateStatus } from '@src/shared/updates/words'
import type { UpdateRelease } from '@src/shared/updates/types'

describe('Worte zum Stand des Updates', () => {
  const de = messagesFor('de')
  const en = messagesFor('en')
  const release: UpdateRelease = { version: '2.0.0', date: '', notes: '', url: '', mode: 'download' }

  it('behauptet erst nach erfolgreicher Prüfung, die App sei aktuell', () => {
    expect(updateStatus({ status: 'idle', checked: false }, de)).toBe('noch nicht geprüft')
    expect(updateStatus({ status: 'cached' }, de)).toBe('Update geladen, noch nicht geprüft')
    expect(updateStatus({ status: 'checking' }, en)).toBe('Checking for updates…')
    expect(updateStatus({ status: 'idle', checked: true }, en)).toBe('Minimap is up to date.')
  })

  it('trennt einen Hinweis vom geladenen, geprüften Paket', () => {
    expect(updateStatus({ status: 'notice', release: { ...release, mode: 'notice' } }, de)).toBe(
      'Update verfügbar: Version 2.0.0'
    )
    expect(updateStatus({ status: 'downloading', release }, de)).toContain('wird heruntergeladen')
    expect(updateStatus({ status: 'ready', release }, en)).toBe('Update available: version 2.0.0 is ready to install.')
    expect(updateStatus({ status: 'failed', manual: true, reason: 'checksum' }, en)).toBe(
      'Update failed: Checksum mismatch'
    )
  })
  it('erklärt, warum die Installation beim Beenden warten kann', () => {
    expect(updateStatus({ status: 'ready', release, deferred: 'busy' }, de)).toContain('liefen noch')
    expect(updateStatus({ status: 'ready', release, deferred: 'unknown' }, en)).toContain('could not check')
    expect(updateStatus({ status: 'failed', manual: true, reason: 'no-release' }, de)).toContain('Noch kein Release')
  })
})
