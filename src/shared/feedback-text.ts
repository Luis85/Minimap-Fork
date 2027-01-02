/** Für Vorschau und Kopieren. Das Projekt und die übrigen Profildaten kennt diese Funktion nicht. */
import type { FeedbackFields } from './feedback'
import type { HostInfo } from './host'
import type { Messages } from './i18n'

export function feedbackReady(fields: FeedbackFields): boolean {
  return !!fields.title.trim() && !!fields.description.trim()
}

export function feedbackText(
  fields: FeedbackFields,
  version: string,
  system: HostInfo['id'],
  words: Messages['feedback']
) {
  const { kind, title, description, steps, includeVersion, includeSystem } = fields
  const body = [`## ${words[kind]}`, description]
  if (kind === 'problem' && steps.trim()) body.push(`## ${words.steps}`, steps)
  const details = []
  if (includeVersion) details.push(`- ${words.version}: ${version}`)
  if (includeSystem) details.push(`- ${words.system}: ${words.systems[system]}`)
  if (details.length) body.push(details.join('\n'))
  return { title: title.trim(), body: body.join('\n\n') }
}
