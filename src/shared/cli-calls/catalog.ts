/**
 * Der Aufrufkatalog (cli-aufrufe/02, ADR 0045): jeder Aufrufweg einmal, je Anbieter in einer eigenen Datei. Bisher die
 * Wege von Claude-Chat und Prüfung; die übrigen folgen mit cli-aufrufe/03 bis 06.
 */
import { ANTIGRAVITY_PATHS } from './antigravity'
import { CLAUDE_PATHS } from './claude'
import { MINIMAP_PATHS } from './minimap'
import type { CallPath } from './types'

export const CLI_CALL_PATHS: readonly CallPath[] = [...CLAUDE_PATHS, ...ANTIGRAVITY_PATHS, ...MINIMAP_PATHS]

export const cliCallPath = (id: string): CallPath | undefined => CLI_CALL_PATHS.find((path) => path.id === id)
