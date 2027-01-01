import { createSessionRegister, createSessionService } from '@src/main/sessions'

/** Tests können das Register vorbelegen und den angeschlossenen Dienst wie im Kern verwenden. */
export function testSessionRegister(...args: Parameters<typeof createSessionRegister>) {
  const register = createSessionRegister(...args)
  return { ...register, ...createSessionService(register) }
}
