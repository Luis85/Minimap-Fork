import type { AbsolutePath } from '../../shared/brands'
import { stricterLimits, type HarnessRules } from './harness-interceptors'
import type { SessionRegister } from './session-register'

/** Eine auswärtige Arbeitskopie kann die Regel des Projekts nur einschränken. */
export function rulesFor(read: SessionRegister['rules'], root: AbsolutePath, cwd: AbsolutePath): HarnessRules {
  if (!read) return { limits: {}, patterns: [] }
  const project = read(root)
  if (root === cwd) return project
  const local = read(cwd)
  return {
    limits: stricterLimits(project.limits, local.limits),
    patterns: project.patterns && local.patterns && [...new Set([...project.patterns, ...local.patterns])]
  }
}
