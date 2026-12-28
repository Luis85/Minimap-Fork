/** Eine Session der Umgebung für die gemeinsamen Proben des Katalogs, ohne Fenster. */
import { createSessionRegister } from '@src/main/sessions'
import type { AbsolutePath } from '@src/shared/brands'
import { sid } from './session-id'

export function sessionReaders(environment: AbsolutePath) {
  const register = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: () => {} }
  )
  register.background(sid('s1'), environment, environment)
  return {
    register,
    refresh: async () => {},
    history: async () => [{ kind: 'message', role: 'user', text: 'Hallo' }] as const
  }
}
