/**
 * Ein Start der App, während schon ein Kern dieses Profil hält (agenten-zugriff/33). Sonst endet er still, und der
 * laufende Kern zeigt sein Fenster (`second-instance`). Kann der das nicht, weil er unter Linux ohne Anzeige läuft,
 * sähe der Nutzer gar nichts: Dann nennt dieser Start den Grund, auf stderr und, hat er selbst eine Anzeige, im Dialog.
 */
import { resolveLanguage } from '../../shared/i18n'
import { messages, useLanguage } from '../../shared/i18n/current'
import type { AppShell } from '../ports/app-shell'
import type { AppParts } from './app-parts'

/** So lange darf der Kern noch starten, bevor er seine Tür hat; so oft sieht dieser Start nach. */
export const CORE_WITHIN_MS = 5_000
const LOOK_AGAIN_MS = 100

type SecondStartParts = Pick<AppParts, 'fixedLanguage'> & Required<Pick<AppParts, 'runningCore'>>

async function coreShowsNone(look: () => ReturnType<SecondStartParts['runningCore']['windows']>): Promise<boolean> {
  for (let waited = 0; waited < CORE_WITHIN_MS; waited += LOOK_AGAIN_MS) {
    const windows = await look()
    if (windows) return windows === 'none'
    await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS))
  }
  return false
}

/** Endet mit 0, wenn der Kern ein Fenster zeigen kann, sonst mit 1 und dem Grund. */
export async function secondStart(
  { runningCore, fixedLanguage }: SecondStartParts,
  shell: Pick<AppShell, 'info' | 'whenReady' | 'preferredLanguages' | 'canShowWindows' | 'exit'>
): Promise<void> {
  const { userData } = shell.info()
  if (!(await coreShowsNone(() => runningCore.windows(userData)))) return shell.exit(0)
  await shell.whenReady()
  useLanguage(resolveLanguage('system', shell.preferredLanguages(), fixedLanguage?.()))
  const { message, detail } = messages().dialogs.noDisplay
  process.stderr.write(`${message} ${detail}\n`)
  if (shell.canShowWindows()) runningCore.tell(message, detail)
  shell.exit(1)
}
