/**
 * Die Liste der Kern-Erweiterungen (erweiterungen/03). Ein Eintrag hier meldet Vertrag, Katalog, Einstellungen,
 * Befehle und Seiten an; seine Haupt- und Renderer-Teile stehen in derselben Folge in `src/main/ipc/plugins/` und
 * `src/renderer/src/plugins/`, die mit `satisfies` gegen diese Liste prüfen. Rezept:
 * `docs/howto/neue-kern-erweiterung.md`.
 *
 * Das Design-Studio steht vor dem Systemmonitor: Beide Bereiche stehen ohne `before` am Ende des Ribbons, das Studio
 * wie früher zuerst.
 */
import { canvasPlugin } from './canvas'
import { checkedPlugins, type Plugin } from './define'
import { designStudioPlugin } from './design-studio'
import { extensionDevelopmentPlugin } from './extension-development'
import { gitPlugin } from './git'
import { inboxPlugin } from './inbox'
import { systemMonitorPlugin } from './system-monitor'
import { pullRequestsPlugin } from './pull-requests'
import { worktreesPlugin } from './worktrees'

export const corePlugins = checkedPlugins([
  gitPlugin,
  designStudioPlugin,
  systemMonitorPlugin,
  inboxPlugin,
  canvasPlugin,
  worktreesPlugin,
  pullRequestsPlugin,
  extensionDevelopmentPlugin
] as const satisfies readonly Plugin[])

export type CorePlugins = typeof corePlugins
