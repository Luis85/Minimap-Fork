/**
 * Ein Start der App, während schon ein Kern dieses Profil hält (agenten-zugriff/33). Sonst endet er still, und der
 * laufende Kern zeigt sein Fenster (`second-instance`). Kann der das nicht, weil er unter Linux ohne Anzeige läuft,
 * sähe der Nutzer gar nichts: Dann nennt dieser Start den Grund, auf stderr und, hat er selbst eine Anzeige, im Dialog.
 *
 * Ohne eigene Anzeige muss alles in einem Zug geschehen: Gibt dieser Aufruf die Kontrolle ab, öffnet Electron die Anzeige
 * und beendet den Prozess mit „Missing X server“ (gemessen mit Electron 45 ohne, mit leerem und mit totem `DISPLAY`).
 */
import { resolveLanguage } from '../../shared/i18n'
import { messages, useLanguage } from '../../shared/i18n/current'
import type { AppShell } from '../ports/app-shell'
import type { AppParts } from './app-parts'

/** So lange darf der Kern noch starten, bevor er seine Tür hat; so oft sieht dieser Start nach. */
export const CORE_WITHIN_MS = 5_000
const LOOK_AGAIN_MS = 100

type SecondStartParts = Pick<AppParts, 'fixedLanguage'> & Required<Pick<AppParts, 'runningCore'>>
type Shell = Pick<AppShell, 'info' | 'whenReady' | 'preferredLanguages' | 'canShowWindows' | 'exit'>
type Look = () => ReturnType<SecondStartParts['runningCore']['windows']>

/** Hält den Prozess an, statt zu warten: Er hat kein Fenster und sonst nichts zu tun. */
function lookBlocking(look: Look): ReturnType<Look> {
  const never = new Int32Array(new SharedArrayBuffer(4))
  for (let waited = 0; waited < CORE_WITHIN_MS; waited += LOOK_AGAIN_MS) {
    const windows = look()
    if (windows) return windows
    Atomics.wait(never, 0, 0, LOOK_AGAIN_MS)
  }
  return undefined
}

async function lookWaiting(look: Look): Promise<ReturnType<Look>> {
  for (let waited = 0; waited < CORE_WITHIN_MS; waited += LOOK_AGAIN_MS) {
    const windows = look()
    if (windows) return windows
    await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS))
  }
  return undefined
}

/** Endet mit 0, wenn der Kern ein Fenster zeigen kann, sonst mit 1 und dem Grund. */
export function secondStart({ runningCore, fixedLanguage }: SecondStartParts, shell: Shell): void {
  const { userData } = shell.info()
  const look: Look = () => runningCore.windows(userData)
  const ownDisplay = shell.canShowWindows() && runningCore.seesDisplay()

  function finish(windows: ReturnType<Look>): void {
    if (windows !== 'none') return shell.exit(0)
    useLanguage(resolveLanguage('system', shell.preferredLanguages(), fixedLanguage?.()))
    const { message, detail } = messages().dialogs.noDisplay
    process.stderr.write(`${message} ${detail}\n`)
    if (!ownDisplay) return shell.exit(1)
    void shell.whenReady().then(() => {
      runningCore.tell(message, detail)
      shell.exit(1)
    })
  }

  if (ownDisplay) void lookWaiting(look).then(finish)
  else finish(lookBlocking(look))
}
