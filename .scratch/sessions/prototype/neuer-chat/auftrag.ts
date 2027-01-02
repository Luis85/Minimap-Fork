/**
 * Was einen guten Auftrag ausmacht, als Auswahl statt als Technik: worum es geht, was herauskommen soll, woran man es erkennt
 * und wie der Agent vorgeht. Daraus entsteht lesbarer Text unter der Nachricht; nichts geht hinaus, was der Nutzer nicht sehen kann.
 */
export type KindId = 'build' | 'fix' | 'understand' | 'review' | 'write'
export type ResultId = 'change' | 'proposal' | 'short' | 'list' | 'table'
export type FieldId = 'happens' | 'expected' | 'audience' | 'done' | 'keep' | 'example'
export interface Brief {
  kind?: KindId | undefined
  result?: ResultId | undefined
  /** Die sichtbaren Angaben; eine leere geht nicht mit. */
  fields: Partial<Record<FieldId, string>>
  /** Vorgabe: an. Eine Rückfrage kostet weniger als ein falsches Ergebnis. */
  ask: boolean
  plan: boolean
  /** „Was ich gerade sehe“. */
  seen?: string | undefined
  /** Treffer der Projektsuche, mit ihrer Art: „Ticket #01 …“. Dateien gehen den Weg der App (`references`). */
  items: string[]
}
export const kinds: KindId[] = ['build', 'fix', 'understand', 'review', 'write']
export const results: ResultId[] = ['change', 'proposal', 'short', 'list', 'table']
export const fieldIds: FieldId[] = ['happens', 'expected', 'audience', 'done', 'keep', 'example']
export const newBrief = (part: Partial<Brief> = {}): Brief => ({ fields: {}, ask: true, plan: false, items: [], ...part })

/** Die Vorgaben je Auftrag: höchstens zwei Angaben, damit es eine Hilfe bleibt und kein Formular wird. */
const presets: Record<KindId, { result: ResultId; plan: boolean; fields: FieldId[] }> = {
  build: { result: 'change', plan: true, fields: ['done'] },
  fix: { result: 'change', plan: false, fields: ['happens', 'expected'] },
  understand: { result: 'short', plan: false, fields: [] },
  review: { result: 'list', plan: false, fields: [] },
  write: { result: 'proposal', plan: false, fields: ['audience'] }
}
/** Ein anderer Auftrag bringt seine Vorgaben mit. Ausgefülltes bleibt immer. */
export function withKind(brief: Brief, kind: KindId | undefined): Brief {
  const filled = Object.fromEntries(Object.entries(brief.fields).filter(([, value]) => value.trim()))
  if (!kind) return { ...brief, kind, result: undefined, plan: false, fields: filled }
  const { result, plan, fields } = presets[kind]
  return { ...brief, kind, result, plan, fields: { ...Object.fromEntries(fields.map((id) => [id, ''])), ...filled } }
}
export const filledFields = ({ fields }: Brief): [FieldId, string][] =>
  fieldIds.flatMap((id): [FieldId, string][] => (fields[id]?.trim() ? [[id, fields[id].trim()]] : []))

export interface BriefWords {
  kinds: Record<KindId, string>
  results: Record<ResultId, string>
  fields: Record<FieldId, string>
  result: string
  seen: string
  given: string
  askLine: string
  planLine: string
}
/** Mehr als die Vorgabe: Nur dann lohnt sich ein Hinweis an der gesendeten Nachricht. */
export const isPlain = (brief: Brief): boolean =>
  brief.ask && !brief.plan && !brief.kind && !brief.result && !brief.seen && !brief.items.length && !filledFields(brief).length
/** Genau der Text, der zur Nachricht hinzukommt. */
export function briefText(brief: Brief, w: BriefWords): string {
  const given = [brief.seen && `${w.seen}: ${brief.seen}`, ...brief.items.map((one) => `${w.given}: ${one}`)]
  const lines = [
    ...given,
    ...filledFields(brief).map(([id, value]) => `${w.fields[id]}: ${value}`),
    brief.result && `${w.result}: ${w.results[brief.result]}`,
    brief.ask && w.askLine,
    brief.plan && w.planLine
  ]
  return lines.filter(Boolean).join('\n')
}
