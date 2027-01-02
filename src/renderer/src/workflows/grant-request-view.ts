/** Was der Mensch an einer Bitte um Freigabe liest (checks/11), am Rechner und am Handy in denselben Worten. */
import type { Messages } from '../../../shared/i18n'
import { lineDiff } from '../../../shared/util/line-diff'
import type { ChangedSource, GrantRequest } from '../../../shared/workflows/grant-requests'

type Right = GrantRequest['rights'][number]
type Words = Pick<Messages['workflows'], 'monitor' | 'canvas'>

/** „Skript · pruefen/lint.mjs“, wie im Startdialog. */
export function rightName({ right, target }: Right, { monitor, canvas }: Words): string {
  const { choices } = canvas.fields
  const known = right === 'prompt' && (target === 'new' || target === 'previous') ? choices[target] : target
  return `${monitor.rights[right]} · ${known}`
}

/** Stufe, Workflow und Schritte; gleiche Namen stehen einmal. */
export const rightDetails = ({ level, workflow, steps, target }: Right, { canvas }: Words): string =>
  [...new Set([canvas.fields.levels[level], workflow, ...steps])].filter((word) => word !== target).join(' · ')

export const sourceDiff = ({ before = '', after = '' }: ChangedSource) => lineDiff(before, after)

export const dayOf = (at: number, language: string): string =>
  new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long' }).format(at)
