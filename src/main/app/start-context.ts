import { createAppFiles } from '../host'
import type { AppShell, AppShellEvents } from '../ports/app-shell'
import { createLifecycle } from './lifecycle'
import type { StartFailure } from './start-failure'
import type { AppParts } from './app-parts'
import { logUncaught, processLog } from '../diagnostics'
import type { AppIpcEvent } from '../ipc/sender'

/** Bereitet Protokoll und Abbau vor, bevor ein Profil geöffnet wird. */
export function startContext(parts: AppParts, shell: AppShell<AppIpcEvent>, failure: StartFailure) {
  const { platform } = parts
  // So früh wie möglich: Auch Fehler beim Start landen in der Datei.
  // Vor dem Protokoll: Die Ordner der App kennt sonst nur die Hülle.
  const appFiles = createAppFiles(shell.info())
  // Das eine Protokoll des Prozesses; jeder Teil bekommt es von hier (architecture/80). Jede Zeile auch auf
  // stdout, mit der Kennung der Anfrage, die der Router vergibt; Stufe und Befunde aus dem Katalog (architecture/120).
  const { log, requests } = processLog(appFiles.logFolder(), parts.env, { ...appFiles.info(), platform: platform.id })
  failure.log = log
  // Die eine Liste der Ressourcen: Abbau und Beenden entstehen daraus (architecture/89).
  const lifecycle = createLifecycle(log)
  failure.lifecycle = lifecycle
  const { own } = lifecycle
  /** Die Ereignisse der Hülle, so angemeldet, dass der Abbau sie wieder abmeldet. */
  const on = <E extends keyof AppShellEvents>(event: E, listener: AppShellEvents[E]): void =>
    void own(shell.on(event, listener))
  own(logUncaught(process, log))
  return { appFiles, log, requests, lifecycle, on }
}
