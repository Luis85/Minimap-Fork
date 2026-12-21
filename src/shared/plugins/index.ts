/**
 * Die Liste der Kern-Erweiterungen (erweiterungen/03). Ein Eintrag hier meldet Katalog, Einstellungen, Befehle und
 * Seiten an; seinen Vertrag meldet `corePluginsWithContract` (`./contracts.ts`) in derselben Folge, damit die
 * Oberfläche die Schemas nicht vor dem ersten Bild lädt. Haupt- und Renderer-Teile stehen in derselben Folge in
 * `src/main/ipc/plugins/` und `src/renderer/src/plugins/`, die mit `satisfies` gegen die Listen prüfen. Rezept:
 * `docs/howto/neue-kern-erweiterung.md`.
 */
import { canvasPlugin } from './canvas'
import type { Plugin } from './define'
import { gitPlugin } from './git'
import { inboxPlugin } from './inbox'
import { interactionsPlugin } from './interactions'
import { systemMonitorPlugin } from './system-monitor'
import { pullRequestsPlugin } from './pull-requests'
import { worktreesPlugin } from './worktrees'

export const corePlugins = [
  gitPlugin,
  systemMonitorPlugin,
  inboxPlugin,
  canvasPlugin,
  worktreesPlugin,
  interactionsPlugin,
  pullRequestsPlugin
] as const satisfies readonly Plugin[]

export type CorePlugins = typeof corePlugins
