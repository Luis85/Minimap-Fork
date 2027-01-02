/**
 * Entwürfe ohne Chat, nur im Speicher dieses Browsers. Jeder hat eine eigene Kennung; der Composer der App führt Text,
 * Dateien, Modell und Rechte darunter (`draftFor`), hier stehen Ziel, Name und Herkunft.
 */
import { filledFields, newBrief, type Brief } from './auftrag'
import { UMFELDER, type UmfeldId } from './einsatz'

export type HandoverPart = 'ask' | 'latest' | 'files'
export type Reason = 'login' | 'limit' | 'disk'
export interface DraftEntry {
  id: string
  /** Leer: Der Chat heißt nach seiner ersten Zeile. */
  name: string
  folder: 'main' | 'worktree' | 'suche'
  /** Anbieter und Konto in einer Wahl. */
  target: TargetId
  kind: 'chat' | 'terminal'
  ticket: string
  text: string
  files: string[]
  model: string
  effort: string | null
  profile: 'read-only' | 'approval'
  from?: { title: string; parts: HandoverPart[] } | undefined
  /** Was am Plus dazukam; gilt für eine Nachricht. */
  brief: Brief
  /** Wo der Nutzer stand, als er begann. */
  around: UmfeldId
  /** Statt eines neuen Chats geht die Nachricht in diesen. */
  to?: string | undefined
  /** Dieser Entwurf ist in einem anderen Fenster offen. */
  elsewhere?: boolean
  /** Warum der letzte Versuch nicht hinausging; bleibt, bis der Nutzer es behebt oder neu sendet. */
  refused?: Reason | undefined
  /** Ein abgebrochener Start hat diesen Worktree schon angelegt. */
  kept?: string | undefined
  /** Was nach dem Neustart nicht mehr zur Wahl stand. */
  lapsed?: { was: string; now: string } | undefined
}
export type TargetId = 'claude:privat' | 'claude:arbeit' | 'codex'
export const targets: { value: TargetId; name: string; provider: 'claude' | 'codex' }[] = [
  { value: 'claude:privat', name: 'Claude · Privat', provider: 'claude' },
  { value: 'claude:arbeit', name: 'Claude · Arbeit', provider: 'claude' },
  { value: 'codex', name: 'Codex', provider: 'codex' }
]
export const providerOf = ({ target }: DraftEntry): 'claude' | 'codex' => targets.find(({ value }) => value === target)!.provider
/** Je Anbieter Modelle mit ihrem Aufwand; das erste ist die Vorgabe. */
export const models = {
  claude: [
    { id: 'sonnet-5-5', efforts: ['low', 'medium', 'high'], defaultEffort: 'medium', images: true },
    { id: 'opus-5-5', efforts: ['low', 'medium', 'high'], defaultEffort: 'high', images: true }
  ],
  codex: [{ id: 'gpt-5-codex', efforts: ['low', 'medium', 'high'], defaultEffort: 'medium', images: true }]
}
const first = (provider: 'claude' | 'codex') => ({ model: models[provider][0]!.id, effort: models[provider][0]!.defaultEffort })

export const handover: Record<'de' | 'en', Record<HandoverPart, string>> = {
  de: {
    ask: 'Wie lange soll eine Anmeldung gültig bleiben?',
    latest: 'Vorschlag: 30 Tage auf eigenen Geräten, 12 Stunden auf fremden. Vor dem Ablauf fragt die App einmal nach. Der Wert steht heute an drei Stellen und sollte an eine.',
    files: 'src/anmeldung/sitzung.ts, src/anmeldung/geraet.ts'
  },
  en: {
    ask: 'How long should a sign-in stay valid?',
    latest: 'Proposal: 30 days on your own devices, 12 hours on others. The app asks once before it expires. The value is in three places today and should be in one.',
    files: 'src/anmeldung/sitzung.ts, src/anmeldung/geraet.ts'
  }
}
const KEY = 'neuer-chat:entwuerfe-5'
const LAST = 'neuer-chat:letzte-wahl'

let count = 0
export const entry = (part: Partial<DraftEntry> = {}): DraftEntry => ({
  id: `entwurf-${Date.now()}-${count++}`,
  name: '', folder: 'main', target: 'claude:privat', kind: 'chat', ticket: '', text: '', files: [],
  ...first(part.target === 'codex' ? 'codex' : 'claude'), profile: 'read-only', brief: newBrief(), around: 'projekt', ...part
})
/** Ein anderer Anbieter bringt sein Modell mit; beim anderen Konto bleibt es. */
export const withTarget = (one: DraftEntry, target: TargetId): Partial<DraftEntry> => {
  const provider = providerOf({ ...one, target })
  return provider === providerOf(one) ? { target } : { target, ...first(provider) }
}
export const two = (): DraftEntry[] => [
  entry({ text: 'Baue den CSV-Export für Berichte. Trennzeichen Semikolon, erste Zeile mit Namen.', files: ['src/export/bericht.ts', 'docs/aufbau.md'], ticket: '02' }),
  entry({ text: 'Warum ist die Suche bei vielen Treffern langsam?', target: 'codex', folder: 'suche' })
]
const more = ['Farben im Dunkeln prüfen', 'Pegel stündlich abrufen', 'Texte kürzen', 'Warnstufen ordnen', 'Karte zeichnen', 'Testdaten erneuern']
export const eight = (): DraftEntry[] => [...two(), ...more.map((text) => entry({ text }))]

/** Anbieter, Modell, Aufwand und Rechte der letzten Nachricht gelten für den nächsten neuen Chat; Ordner, Art und Ticket nicht. */
export function remember({ target, model, effort, profile }: DraftEntry): void {
  localStorage.setItem(LAST, JSON.stringify({ target, model, effort, profile }))
}
/** Aus dem Speicher kommt nur, was es noch gibt; sonst gelten die Vorgaben. */
function parsed(key: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '{}')
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? { ...value } : {}
  } catch {
    return {}
  }
}
const known = (one: Partial<DraftEntry>): boolean => {
  const target = targets.find(({ value }) => value === one.target)
  return !!target && models[target.provider].some(({ id }) => id === one.model)
}
const SHARE = 'neuer-chat:ansicht-teilen'
/** Anfangs aus; das Gerät merkt sich die Wahl (remote-control/353). */
export const shares = (): boolean => localStorage.getItem(SHARE) === 'an'
export const setShares = (on: boolean): void => localStorage.setItem(SHARE, on ? 'an' : 'aus')
export function lastChoice(): Partial<DraftEntry> {
  const last = parsed(LAST) as Partial<DraftEntry>
  return known(last) ? last : {}
}

/** Ein Entwurf ohne Text, Name, Datei, Angabe und Herkunft ist leer: Er verschwindet beim Schließen. */
export const isEmpty = ({ text, name, files, from, brief }: DraftEntry): boolean =>
  !filledFields(brief).length && !brief.items.length && !brief.notes.length && !brief.kind && !text.trim() && !name.trim() && !files.length && !from

export interface Saved<Chat> {
  scene: string
  drafts: DraftEntry[]
  chats: Chat[]
  open?: string | undefined
}
/** Ein Eintrag aus einer älteren Fassung bekommt, was ihm fehlt. */
function whole<One extends Partial<DraftEntry>>(one: One): One & DraftEntry {
  const base = entry()
  const { brief, around } = one
  return {
    ...base,
    ...one,
    ...(known(one) ? {} : { target: base.target, model: base.model, effort: base.effort }),
    around: around && around in UMFELDER ? around : base.around,
    files: one.files ?? [],
    brief: { ...base.brief, ...brief, fields: brief?.fields ?? {}, items: brief?.items ?? [], notes: (brief?.notes ?? []).filter((one) => typeof one === 'object'), own: brief?.own ?? [] }
  }
}
export function stored<Chat extends DraftEntry>(scene: string): Saved<Chat> | undefined {
  const saved = parsed(KEY) as Partial<Saved<Chat>>
  if (saved.scene !== scene || !Array.isArray(saved.drafts) || !Array.isArray(saved.chats)) return undefined
  const entries = <One>(all: One[]) => all.filter((one) => typeof one === 'object' && one !== null)
  return { scene, drafts: entries(saved.drafts).map((one) => whole(one)), chats: entries(saved.chats).map((one) => whole(one)), open: saved.open }
}
export const store = <Chat>(saved: Saved<Chat>): void => localStorage.setItem(KEY, JSON.stringify(saved))
