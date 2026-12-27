import { describe, expect, it } from 'vitest'
import type { SecretMoveResult } from '@src/shared/setting-definitions/secret'
import { mountWithApp } from '@tests/unit/mount'
import SecretMoveState from '@src/renderer/src/components/settings/SecretMoveState.vue'

const shown = (result: SecretMoveResult, language: 'de' | 'en' = 'de') => {
  const { wrapper } = mountWithApp(SecretMoveState, { props: { result }, language })
  const state = { text: wrapper.text(), role: wrapper.find('[role=status]').exists() }
  wrapper.unmount()
  return state
}

describe('SecretMoveState: ein gescheiterter Umzug als Wort (app-rahmen/123, A28)', () => {
  it.each([
    [{ reason: 'unavailable' }, 'Im Klartext · Kein Schlüsselbund', 'In plain text · No keychain'],
    [{ reason: 'failed' }, 'Im Klartext · Umzug gescheitert', 'In plain text · Move failed'],
    [{ reason: 'plaintext-left' }, 'Im Klartext · Umzug unvollständig', 'In plain text · Move incomplete']
  ] as const)('nennt %j, deutsch und englisch', (result, german, english) => {
    expect(shown(result)).toEqual({ text: german, role: true })
    expect(shown(result, 'en').text).toBe(english)
  })

  it('zeigt nach einem gelungenen Umzug nichts', () => {
    expect(shown({ moved: true })).toEqual({ text: '', role: false })
  })
})
