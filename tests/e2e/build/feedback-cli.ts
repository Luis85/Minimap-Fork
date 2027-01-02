/** Der Feedback-Adapter im Testbuild startet den nachgebildeten GitHub-CLI-Prozess mit dem Testprofil. */
import { existsSync } from 'node:fs'
import { isAbsolute, join, resolve } from 'node:path'
import type { GhProgram } from '../../../src/main/adapters/github-cli/command'
import { createFeedbackGitHub } from '../../../src/main/adapters/github-cli/feedback'
import type { FeedbackGitHub } from '../../../src/main/ports/feedback-github'
import { fixtureRoot } from '../../fakes/platform'

const home = join(fixtureRoot, 'feedback-cli')
const standIn = resolve(import.meta.dirname, '../../tests/fakes/feedback-e2e.mjs')
const program: GhProgram = () => {
  const node = process.env['MINIMAP_E2E_NODE']
  if (node && isAbsolute(node) && existsSync(join(home, 'mode'))) return { file: node, before: [standIn, home] }
  return undefined
}

export const feedbackE2E: FeedbackGitHub = createFeedbackGitHub(program)
