/**
 * Der Aufrufkatalog (cli-aufrufe/02, ADR 0045): jeder Aufrufweg einmal, je Anbieter in einer eigenen Datei. Die Wege von
 * Claude (02, 03) und Antigravity (05); die übrigen folgen mit cli-aufrufe/04 und 06.
 */
import { ANTIGRAVITY_PATHS } from './antigravity'
import { CLAUDE_PATHS } from './claude'
import { CLAUDE_RUN_PATHS } from './claude-runs'
import type { CallPath } from './types'

export const CLI_CALL_PATHS: readonly CallPath[] = [...CLAUDE_PATHS, ...CLAUDE_RUN_PATHS, ...ANTIGRAVITY_PATHS]

export const cliCallPath = (id: string): CallPath | undefined => CLI_CALL_PATHS.find((path) => path.id === id)
