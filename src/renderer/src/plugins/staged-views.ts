/** VERSUCH (oberflaechen-architektur/12): die eine Liste der montiert bleibenden Ansichten, wie `plugins/index.ts`. */
import type { StagedView } from '../frame/staged-view'
import { terminalViews } from '../terminal/terminal-views'

export const stagedViews: readonly StagedView[] = [...terminalViews]
