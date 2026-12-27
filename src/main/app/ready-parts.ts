/**
 * Was der Zusammenbau erst tut, wenn die Hülle bereit ist: Rechte, Schemata, Routen, Menü, Tray und das erste
 * Fenster, in dieser Reihenfolge (`tests/unit/main/app/compose.test.ts`). Was nach „bereit“ neu dazukommt, steht
 * hier und nicht in `compose.ts`.
 */
import type { AppShell } from '../ports/app-shell'
import type { Disposable } from '../ports/disposable'
import type { AppCommands } from '../ports/menu-host'
import type { PtyPort } from '../ports/pty'
import type { AppWindows } from '../windows'
import type { WindowRegistry } from '../ports/window-registry'
import type { SandboxOrphans } from '../sandbox'
import type { AppLanguage } from '../i18n'
import type { MenuParts } from '../menu'
import type { AppParts } from './app-parts'
import type { hostOf } from './extension-host-parts'
import type { createLifecycle } from './lifecycle'
import type { composeStartupStatus } from './provider-registry'
import { handleSchemes } from './scheme-parts'
import { failStart, type StartFailure } from './start-failure'
import { showOnActivate } from './window-lifecycle'

type Own = ReturnType<typeof createLifecycle>['own']

interface ReadyParts {
  lifecycle: Pick<ReturnType<typeof createLifecycle>, 'alive'>
  own: Own
  failure: StartFailure
  on: (event: 'activate', listener: () => void) => void
  startReport: { ready(): void; window(pageId: number | undefined): void }
  /** Die Schemata für HTML-Rahmen, Bilder und Bündel der Nutzer-Erweiterungen. */
  schemes: Parameters<typeof handleSchemes>[2]
  language: Pick<AppLanguage, 'useChosenLanguage'>
  pty: Pick<PtyPort, 'warmUp'>
  /** Meldet die Routen an (`request-routes.ts`). */
  routeRequests(): void
  menu: AppParts['menu']
  /** Was das App-Menü braucht, außer der Hülle und dem, was der Erweiterungs-Host beiträgt. */
  menuParts: Omit<MenuParts, 'shell' | 'restartWithoutExtensions' | 'userCommands'>
  hosted: Pick<ReturnType<typeof hostOf>, 'host' | 'userMenu'>
  tray: { start(): Disposable }
  windows: Pick<AppWindows, 'showStartWindow' | 'bringAppToFront' | 'hasVisibleWindow'>
  registry: Pick<WindowRegistry, 'startPage' | 'pages'>
  startupStatus: Pick<ReturnType<typeof composeStartupStatus>, 'start'>
  /** Klartext aus alten Einstellungen in den Schlüsselbund des Systems, der erst jetzt antwortet (app-rahmen/133). */
  bringSecrets(): Promise<void>
  /** Sandboxes aus einem früheren Lauf (sandbox-projekt/06). */
  orphans: Pick<SandboxOrphans, 'start'>
  quitting: { isQuitting(): boolean }
  /** Vergleicht den Stand der App mit dem letzten (remote-control/142). */
  reportUpdate(): Promise<void>
  /** Nur mit dem Dienst beim Entwickeln (remote-control/121). */
  followUpdate?: (() => Disposable) | undefined
  /** Der Kern ohne Fenster (`minimap serve`): meldet „bereit“, statt Tray und Startfenster zu öffnen. */
  served?: () => void
  /** Ebenso: gleich vor dem Fenster zu `activate`; `false` öffnet keins. */
  activating?: () => boolean
}

/** Startet nach „bereit“; das App-Menü geht an `menuReady`, sobald es steht. */
export function startWhenReady(
  shell: Pick<AppShell, 'whenReady' | 'restrictPermissions' | 'handleScheme' | 'on' | 'exit'>,
  ready: ReadyParts,
  menuReady: (menu: AppCommands) => void
): void {
  const { own, windows, registry, quitting } = ready
  shell
    .whenReady()
    .then(() => {
      // Abgebaut, bevor die Hülle bereit war: nichts mehr anmelden.
      if (!ready.lifecycle.alive) return
      ready.startReport.ready()
      // Die Seite bekommt kein Recht, sie zeigt nur eigene Seiten. Auch Zwischenablage
      // und Links laufen über den Vertrag, nicht über `navigator.clipboard`.
      own(shell.restrictPermissions(() => false))
      // Vor dem ersten Fenster: Getrennte Schemata für HTML-Rahmen, Bilder und Bündel der Nutzer-Erweiterungen.
      handleSchemes(own, shell, ready.schemes)
      ready.language.useChosenLanguage()
      // Unter Windows steht der Helfer für alle Terminals bereit, bevor das erste anhängt.
      ready.pty.warmUp()
      ready.routeRequests()
      menuReady(
        own(
          ready.menu({
            ...ready.menuParts,
            shell,
            restartWithoutExtensions: () => ready.hosted.host.restart(true),
            userCommands: ready.hosted.userMenu
          })
        )
      )
      if (ready.served) ready.served()
      else {
        // Der eine Tray der App (ADR 0025), solange sie läuft.
        own(ready.tray.start())
        windows.showStartWindow()
        ready.startReport.window(registry.startPage()?.pageId)
      }
      // Nach dem ersten Fenster: Es lädt seine Projekte, während die Anbieter antworten.
      ready.startupStatus.start()
      // Nach den Routen: Wer `app.updated` abonniert, hört schon zu.
      void ready.reportUpdate()
      if (ready.followUpdate) own(ready.followUpdate())
      void ready.bringSecrets()
      // Nicht abgewartet. Zuletzt angemeldet, beim Beenden also zuerst zu Ende: Danach löscht das Beenden selbst.
      own(ready.orphans.start())
      // Erst nach „bereit“: Wer die App über das Dock aktiviert (macOS), bekommt die Startseite
      // oder, sind alle Fenster verborgen, das zuletzt benutzte (app-rahmen/79).
      ready.on('activate', () => {
        if (quitting.isQuitting() || ready.activating?.() === false) return
        showOnActivate(windows, registry.pages().length)
      })
    })
    .catch((error: unknown) => failStart(error, ready.failure, shell))
}
