/**
 * Die Liste der Kern-Erweiterungen (erweiterungen/03). Ein Eintrag hier meldet Vertrag, Katalog, Einstellungen,
 * Befehle und Seiten an; seine Haupt- und Renderer-Teile stehen in derselben Folge in `src/main/ipc/plugins/` und
 * `src/renderer/src/plugins/`, die mit `satisfies` gegen diese Liste prüfen. Rezept:
 * `docs/howto/neue-kern-erweiterung.md`.
 */
import type { Plugin } from './define'

export const corePlugins = [] as const satisfies readonly Plugin[]

export type CorePlugins = typeof corePlugins
