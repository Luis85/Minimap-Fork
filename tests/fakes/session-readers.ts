/** Eine Session der Umgebung für die gemeinsamen Proben des Katalogs, ohne Fenster. */
import { createSessionRegister } from '@src/main/sessions'
import type { AbsolutePath } from '@src/shared/brands'
import { sid } from './session-id'

export function sessionReaders(environment: AbsolutePath) {
  const register = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: () => {} }
  )
  register.start({
    handle: sid('s1'),
    place: { environment, cwd: environment },
    provider: 'codex',
    kind: 'native',
    holder: 'core',
    origin: { source: 'app' }
  })
  return {
    register,
    commands: {
      start: async () => ({ ok: true, value: { session: sid('s1') } }) as const,
      edit: async () => ({ ok: true, value: { session: sid('s1') } }) as const
    },
    refresh: async () => {},
    history: async () => [{ kind: 'message', role: 'user', text: 'Hallo' }] as const
  }
}
