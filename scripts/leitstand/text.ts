/** Der Leitstand als Text für das Terminal, in derselben Reihenfolge wie die Seite. */
import { TEXT } from './beschriftung.ts'
import type { Overview } from './rechnen.ts'

const line = (value: string | null | undefined): string => (value ?? '').replace(/\s+/gu, ' ').trim()
const sentences = (...parts: (string | undefined)[]): string => parts.filter(Boolean).join(' ')

export function toText(state: Overview): string {
  const { page, text } = TEXT
  const { summary, progress: p } = state
  const rows = <T>(items: readonly T[], empty: string, write: (item: T) => string): string[] =>
    items.length ? items.map((one) => `- ${write(one)}`) : [empty]
  const section = (title: string, body: string[]): string[] => (body.length ? ['', `## ${title}`, ...body] : [])
  const stages = state.counts.map(({ stage, count }) => `${count} ${stage}`).join(' · ')
  return [
    `# ${line(state.title)}`,
    `${summary.status}. ${line(summary.headline)}`,
    ...(p.total ? [text.progress(p.total, p.built, p.proven, p.delivered)] : []),
    ...(state.pace ? [text.pace(page.pace[state.pace])] : []),
    ...p.strands.flatMap(({ title, metrics: { ready, yours, criteria } }) => {
      const parts = [
        typeof ready === 'number' ? text.ready(ready) : '',
        yours ? text.yours(yours) : '',
        criteria?.total ? text.criteria(criteria.done, criteria.total) : ''
      ].filter(Boolean)
      return parts.length ? [text.metrics(line(title), parts)] : []
    }),
    ...section(page.where, rows(summary.where.slice(), page.whereNone, line)),
    ...section(page.stuck, rows(summary.stuck.slice(), page.nowhere, line)),
    ...section(
      text.waiting,
      rows(state.questions, text.nothing, (q) =>
        sentences(
          `${line(q.text)} [${q.id}]`,
          q.recommendation ? `${page.recommendation} ${line(q.recommendation)}` : '',
          q.blocks ? page.blocks(line(q.blocks)) : ''
        )
      )
    ),
    ...section(text.packageList, [
      text.packages(state.packages.length, stages),
      ...rows(state.packages, text.noPackages, (one) =>
        sentences(
          `${line(one.title ?? one.id)}: ${one.stage}${one.hold ? '.' : ''}`,
          one.hold && page.hold(line(one.hold))
        )
      )
    ]),
    ...section(
      page.departments,
      rows(
        state.departments,
        text.noDepartments,
        (one) => `${line(one.title)}: ${line(one.problem ?? [one.state, one.doing].filter(Boolean).join(', '))}`
      )
    ),
    ...section(
      page.warnings,
      state.warnings.map((one) => `- ${line(one)}`)
    )
  ].join('\n')
}
