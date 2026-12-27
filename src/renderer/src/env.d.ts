import type { MinimapApi } from '../../shared/contract'

declare global {
  /** Nur im E2E-Build wahr. */
  const __MINIMAP_E2E__: boolean

  /** Nur auf der Handyseite gesetzt (vite.config.phone.ts). */
  interface ImportMetaEnv {
    readonly MINIMAP_VERSION?: string
  }

  interface Window {
    minimap: MinimapApi
  }

  /** Das Angebot des Browsers, die Seite zu installieren (`phone/composables/use-install.ts`). */
  interface InstallEvent extends Event {
    prompt(): Promise<unknown>
  }

  /** Beide Ereignisse kennt nur Chromium, TypeScript darum nicht. */
  interface WindowEventMap {
    beforeinstallprompt: InstallEvent
    appinstalled: Event
  }
}
