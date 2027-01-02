/** Bestätigung einer Arbeitsstandswahl am Chat, auch wenn die Liste beim Nachlesen schon weiter ist. */
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { NOTICE_TTL, useNoticesStore } from './notices'

/** Eine belegte Fassung wurde nicht angehängt. Nur die noch aktuelle Wahl meldet das im Fenster. */
export async function saveWorkContextTarget(
  input: Parameters<typeof api.workContexts.attachSession>[0],
  current: () => boolean
) {
  const reply = await api.workContexts.attachSession(input).catch(() => undefined)
  if (!reply) return false
  if ('value' in reply) return true
  if (input.attached && reply.reason === 'busy' && current()) {
    useNoticesStore().show({
      kind: 'window',
      tone: 'error',
      text: m().workContextSessions.attachmentBusy,
      ttl: NOTICE_TTL.window
    })
  }
  return false
}
