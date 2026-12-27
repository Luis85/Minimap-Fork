/**
 * Die Daten der Kern-Erweiterung `git` samt ihrem Vertrag und ihren Operationen der Agenten-API (git/08), für Haupt, Preload und `src/shared/contract/index.ts`.
 * Getrennt von `./index.ts`, damit die Schemas nicht im Einstieg der Oberfläche landen (`npm run budget`).
 */
import { git } from '../../contract/git'
import { gitActions } from '../../contract/git-actions'
import { gitBar } from '../../contract/git-bar'
import { definePlugin, withContract } from '../define'
import { gitPlugin } from './index'
import { gitOperations } from './operations'
import { gitShowOperations } from './show-operations'
import { gitWorktreeOperations } from './worktree-operations'

const plugin = definePlugin({
  ...gitPlugin,
  operations: [...gitOperations, ...gitWorktreeOperations, ...gitShowOperations]
})

export const gitWithContract = withContract(plugin, { git, gitActions, gitBar })
