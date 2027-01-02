/**
 * Was einen guten Auftrag ausmacht, als Auswahl statt als Technik: worum es geht, was herauskommen soll, woran man es erkennt
 * und wie der Agent vorgeht. Daraus entsteht lesbarer Text unter der Nachricht; nichts geht hinaus, was der Nutzer nicht sehen kann.
 */
export type KindId = 'build' | 'fix' | 'understand' | 'review' | 'write'
export type ResultId = 'change' | 'proposal' | 'short' | 'list' | 'table'
export type FieldId = 'happens' | 'expected' | 'audience' | 'done' | 'keep' | 'example'
/** Eine Rückmeldung zu einer Stelle in einem Clickdummy. */
export interface Note {
  card: string
  title: string
  version: number
  target: string
  text: string
}
export interface Brief {
  kind?: KindId | undefined
  result?: ResultId | undefined
  /** Die sichtbaren Angaben; eine leere geht nicht mit. */
  fields: Partial<Record<FieldId, string>>
  /** Vorgabe: an. Eine Rückfrage kostet weniger als ein falsches Ergebnis. */
  ask: boolean
  /** Was der Agent darüber schon weiß: Im laufenden Chat geht der Satz nur noch nach einer Änderung mit. */
  told?: boolean | undefined
  plan: boolean
  /** Ergebnis und „Erst planen“, die der Nutzer selbst gewählt hat; eine andere Art überschreibt sie nicht. */
  own: ('result' | 'plan')[]
  /** Eine Schnellaktion, die etwas anlegt. */
  writes?: boolean | undefined
  notes: Note[]
  /** „Ansicht teilen“: was gerade offen ist. Bleibt an, bis der Nutzer es ausschaltet. */
  seen?: string | undefined
  /** Treffer der Projektsuche, mit ihrer Art: „Ticket #01 …“. Dateien gehen den Weg der App (`references`). */
  items: string[]
}
export const kinds: KindId[] = ['build', 'fix', 'understand', 'review', 'write']
export const results: ResultId[] = ['change', 'proposal', 'short', 'list', 'table']
export const fieldIds: FieldId[] = ['happens', 'expected', 'audience', 'done', 'keep', 'example']
export const newBrief = (part: Partial<Brief> = {}): Brief => ({ fields: {}, ask: true, plan: false, own: [], notes: [], items: [], ...part })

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
  const preset = kind && presets[kind]
  const result = brief.own.includes('result') ? brief.result : preset?.result
  const plan = brief.own.includes('plan') ? brief.plan : !!preset?.plan
  const fields = preset?.fields ?? []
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
  kind: string
  askLine: string
  noAskLine: string
  planLine: string
  note: (n: number, title: string, version: number, target: string, text: string) => string
}
/** Nummeriert nach ihrer Reihenfolge. */
export const notesOf = ({ notes }: Brief, w: BriefWords): string[] => notes.map((one, at) => w.note(at + 1, one.title, one.version, one.target, one.text))
/** Nach dem Senden gelten wieder die Vorgaben; ob er nachfragen soll, weiß der Agent jetzt. */
export const nextBrief = ({ ask, seen }: Brief): Brief => newBrief({ ask, told: ask, seen })
/** Eine zurückgenommene Nachricht bringt ihre Angaben mit; was inzwischen gewählt wurde, geht vor. */
export const rejoin = (back: Brief, now: Brief): Brief => ({
  ...now,
  kind: now.kind ?? back.kind,
  result: now.result ?? back.result,
  fields: { ...back.fields, ...now.fields },
  plan: now.plan || back.plan,
  ask: now.ask === now.told ? back.ask : now.ask,
  told: back.told,
  own: [...new Set([...back.own, ...now.own])],
  writes: now.writes || back.writes,
  notes: [...back.notes, ...now.notes],
  items: [...new Set([...back.items, ...now.items])]
})
/** Genau der Text, der zur Nachricht hinzukommt. */
export function briefText(brief: Brief, w: BriefWords): string {
  const given = [brief.seen && `${w.seen}: ${brief.seen}`, ...brief.items.map((one) => `${w.given}: ${one}`)]
  const lines = [
    brief.kind && `${w.kind}: ${w.kinds[brief.kind]}`,
    ...given,
    ...notesOf(brief, w),
    ...filledFields(brief).map(([id, value]) => `${w.fields[id]}: ${value}`),
    brief.result && `${w.result}: ${w.results[brief.result]}`,
    brief.ask !== (brief.told ?? false) && (brief.ask ? w.askLine : w.noAskLine),
    brief.plan && w.planLine
  ]
  return lines.filter(Boolean).join('\n')
}
