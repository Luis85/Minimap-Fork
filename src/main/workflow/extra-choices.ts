import { safeParse } from 'valibot'
import { extraChoices, type ExtraChoice, type ExtraScope } from '../../shared/workflow/extra-changes'
import { APP_FILES, type AppData } from '../ports/app-data'
import { asObject } from '../../shared/util/as-object'

export function extraDecisions(data: AppData) {
  const file = APP_FILES.extraChoices
  const key = (root: string, scope: ExtraScope) =>
    JSON.stringify([root, scope.ticket, scope.worktree, scope.assignment, scope.head])
  function read(root: string, scope: ExtraScope) {
    const parsed = safeParse(extraChoices, asObject(data.read(file))[key(root, scope)])
    return parsed.success ? parsed.output : []
  }
  return {
    list(root: string, scope: ExtraScope) {
      try {
        return read(root, scope)
      } catch {
        return []
      }
    },
    choose(root: string, scope: ExtraScope, choice: ExtraChoice) {
      try {
        const rest = read(root, scope).filter((item) => item.path !== choice.path || item.source !== choice.source)
        if (choice.decision !== 'clear') rest.push(choice)
        data.setKey(file, key(root, scope), rest)
        return true
      } catch {
        return false
      }
    }
  }
}
