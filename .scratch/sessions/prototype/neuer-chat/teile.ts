/**
 * Was im begonnenen Chat geschieht, für Rechner und Handy gleich: Entscheidungen und Clickdummys beantworten, abzweigen, zitieren,
 * senden, zurücknehmen. Geschrieben wird immer im Composer. Regel für alles hier: Was jemand getippt hat, steht danach noch da.
 */
import { computed, nextTick, ref, watch, type ComputedRef } from 'vue'
import { entryPath } from '@src/shared/brands'
import type { useNativeChatStore } from '@src/renderer/src/stores/native-chat'
import { briefText, newBrief, nextBrief, notesOf, rejoin } from './auftrag'
import type { DraftEntry } from './entwuerfe'
import type { Own, Running } from './lauf'
import type { texts } from './texte'

export interface Decision {
  kind: 'decision'
  id: string
  title: string
  question: string
  options: string[]
  chosen?: string | undefined
  result?: string | undefined
  state: 'open' | 'answered' | 'declined'
}
export interface Prototype {
  kind: 'prototype'
  id: string
  title: string
  version: number
  state: 'new' | 'noted' | 'accepted'
}
/** Wohin die nächste Nachricht geht, wenn nicht einfach in den Chat. Es gibt immer nur ein Ziel; ein neues ersetzt das alte. */
export interface Aim {
  kind: 'own' | 'ask' | 'branch'
  /** Die Entscheidung. */
  id: string
  /** Ab welcher Zeile abgezweigt wird. */
  at?: number | undefined
  title: string
  /** Der Entwurf, der vorher im Feld stand; danach kommt er zurück. */
  kept: string
  /** Was das Ziel selbst ins Feld gestellt hat; unverändert muss es niemand behalten. */
  given: string
}
interface Run<Chat> {
  begin: (chat: Chat) => void
  send: (chat: Chat, row: Own) => void
  withdraw: (chat: Chat, index: number) => Own | undefined
}
type Field = Pick<ReturnType<ReturnType<typeof useNativeChatStore>['draftFor']>, 'text' | 'references'>
const join = (...texts: string[]) => texts.map((one) => one.trim()).filter(Boolean).join('\n\n')
const filesIn = ({ references }: Field) => references.flatMap((one) => (one.kind === 'file' ? [String(one.entry)] : []))

export function useParts<Chat extends Running>(options: {
  chat: ComputedRef<Chat | undefined>
  run: Run<Chat>
  words: (typeof texts)['de']
  /** Das Feld und die Angaben dieses Chats. */
  field: () => Field | undefined
  entry: () => DraftEntry | undefined
  focus: () => void
}) {
  const { chat, run, words, field, entry, focus } = options
  const viewed = ref<string>()
  /** Zählt, was der Nutzer selbst absetzt: Nur dann springt der Verlauf ans Ende. */
  const sent = ref(0)
  const find = (id: string | undefined) => chat.value?.messages.find((row): row is Decision | Prototype => (row.kind === 'decision' || row.kind === 'prototype') && row.id === id)
  const decision = (id: string): Decision | undefined => {
    const row = find(id)
    return row?.kind === 'decision' && row.state === 'open' ? row : undefined
  }
  const prototype = (id: string | undefined): Prototype | undefined => {
    const row = find(id)
    return row?.kind === 'prototype' ? row : undefined
  }
  const aim = computed(() => chat.value?.aim)
  watch(chat, (now, before) => now !== before && (viewed.value = undefined), { flush: 'sync' })

  /** Beendet das Ziel. Der Entwurf kommt zurück, und was zum Ziel getippt wurde, bleibt darunter stehen. */
  function end(): void {
    const box = field()
    const now = chat.value?.aim
    if (!box || !now || !chat.value) return
    chat.value.aim = undefined
    box.text = join(now.kept, box.text.trim() === now.given.trim() ? '' : box.text)
  }
  function start(id: string, kind: 'own' | 'ask'): void {
    const row = decision(id)
    const box = field()
    if (!row || !box || !chat.value) return
    const old = chat.value.aim
    // Zwischen Antwort und Rückfrage wechselt nur das Ziel, nicht der Text.
    if (old && old.kind !== 'branch') chat.value.aim = { ...old, kind, id, title: row.title }
    else {
      end()
      chat.value.aim = { kind, id, title: row.title, kept: box.text, given: '' }
      box.text = ''
    }
    focus()
  }
  /** Ab einer eigenen Nachricht steht diese zum Ändern im Feld; ab einer Antwort bleibt, was schon dasteht. */
  function branch(at: number): void {
    const row = chat.value?.messages[at]
    const box = field()
    if (!chat.value || !box || (row?.kind !== 'own' && row?.kind !== 'answer')) return
    const same = chat.value.aim?.at === at
    end()
    // Derselbe Knopf noch einmal hebt es auf.
    if (same) return focus()
    const own = row.kind === 'own'
    chat.value.aim = { kind: 'branch', id: '', at, title: row.text.split('\n')[0] ?? '', kept: own ? box.text : '', given: own ? row.text : '' }
    if (own) box.text = row.text
    focus()
  }
  const toCard = (id: string, center = false) =>
    void nextTick(() => {
      const card = document.querySelector<HTMLElement>(`[data-card="${id}"]`)
      if (center) card?.scrollIntoView({ block: 'center' })
      card?.focus({ preventScroll: true })
    })
  function settle(id: string, state: 'answered' | 'declined', result?: string): void {
    const row = decision(id)
    if (!row || !chat.value) return
    if (chat.value.aim?.id === id) end()
    Object.assign(row, { state, result })
    sent.value++
    run.begin(chat.value)
    toCard(id)
  }

  const halves = (id: string) => Object.entries(chat.value?.marks?.[id] ?? {}).filter(([, text]) => text.trim())
  function write(target: string, text: string): void {
    const id = viewed.value
    if (!chat.value || !id) return
    chat.value.marks = { ...chat.value.marks, [id]: { ...chat.value.marks?.[id], [target]: text } }
  }
  /** Eine Rückmeldung steht gleich im Composer. Die Nummer bekommt sie erst beim Anzeigen: So bleibt keine Lücke. */
  function note(target: string, text: string): void {
    const row = prototype(viewed.value)
    const one = entry()
    if (!row || !one) return
    one.brief = { ...one.brief, notes: [...one.brief.notes, { card: row.id, title: row.title, version: row.version, target, text: text.trim() }] }
    write(target, '')
  }
  function add(text: string): void {
    const box = field()
    if (box) box.text = [box.text.trim(), text].filter(Boolean).join('\n\n')
    focus()
  }

  return {
    sent,
    intent: computed(() => (aim.value && aim.value.kind !== 'branch' ? { kind: aim.value.kind, title: aim.value.title } : undefined)),
    spot: computed(() => (aim.value?.kind === 'branch' ? aim.value.at : undefined)),
    spotText: computed(() => (aim.value?.kind === 'branch' ? aim.value.title : undefined)),
    end: () => (end(), focus()),
    start,
    branch,
    add,
    quote: (text: string) => add(`${text.replace(/^/gm, '> ')}\n\n`),
    write,
    note,
    marks: computed(() => (viewed.value ? chat.value?.marks?.[viewed.value] : undefined) ?? {}),
    /** Solange eine Rückmeldung im Feld steht oder halb geschrieben ist, steht „Abnehmen“ nicht zur Wahl. */
    noted: (id: string): boolean => !!entry()?.brief.notes.some(({ card }) => card === id) || !!halves(id).length,

    /** Die nächste Nachricht im begonnenen Chat, mit allem, was am Composer hängt. */
    send(branchOff: (from: Chat, at: number, row: Own) => void): void {
      const one = chat.value
      const box = field()
      const from = entry()
      if (!one || !box || !from) return
      sent.value++
      const now = one.aim
      const text = box.text.trim()
      if (now && now.kind !== 'branch' && text) {
        viewed.value = undefined
        one.aim = undefined
        box.text = now.kept
        if (now.kind === 'own') settle(now.id, 'answered', text)
        else run.send(one, { kind: 'own', text, about: now.id, carried: { from: undefined, files: [], ticket: '', extra: words.card.about(now.title) } })
        return
      }
      // Halb geschriebene Rückmeldungen aus der offenen Ansicht gehen mit.
      if (viewed.value) for (const [target, half] of halves(viewed.value)) note(target, half)
      viewed.value = undefined
      const { brief } = from
      const files = filesIn(box)
      const row: Own = { kind: 'own', text, card: brief.notes.at(-1)?.card, back: { files, brief }, carried: { from: undefined, files, ticket: '', items: [...brief.items], notes: notesOf(brief, words.brief), extra: briefText(brief, words.brief) } }
      from.brief = nextBrief(brief)
      box.text = ''
      box.references = []
      if (now?.kind !== 'branch') return run.send(one, row)
      one.aim = undefined
      box.text = now.kept
      branchOff(one, now.at ?? 0, row)
    },
    /** Die Daumen und „Bring mich auf Stand“ senden sofort; dafür sind sie da. */
    judge(text: string, label?: string): void {
      if (!chat.value) return
      sent.value++
      run.send(chat.value, { kind: 'own', text, label, auto: true })
    },
    /** Alles steht wieder da, wo es war: Text, Dateien, Angaben, Ziel und der Stand der Karte. */
    withdraw(index: number): void {
      const back = chat.value && run.withdraw(chat.value, index)
      const box = field()
      const one = entry()
      if (!back || !box || !one) return
      const card = prototype(back.card)
      if (card) card.state = 'new'
      if (back.auto) return focus()
      if (back.about && decision(back.about)) start(back.about, 'ask')
      box.text = join(back.text, box.text)
      for (const path of back.back?.files ?? []) if (!filesIn(box).includes(path)) box.references.push({ kind: 'file', entry: entryPath(path) })
      one.brief = rejoin(back.back?.brief ?? newBrief(), one.brief)
      focus()
    },

    choose(id: string, option: string): void {
      const row = decision(id)
      if (row) row.chosen = option
    },
    answer: (id: string) => settle(id, 'answered', decision(id)?.chosen),
    decline: (id: string) => settle(id, 'declined'),
    viewed: computed(() => prototype(viewed.value)),
    view(id: string | undefined): void {
      const before = viewed.value
      viewed.value = id
      if (!id && before) toCard(before, true)
    },
    accept(id: string): void {
      const row = prototype(id)
      if (!row || row.state !== 'new' || !chat.value) return
      row.state = 'accepted'
      viewed.value = undefined
      sent.value++
      run.send(chat.value, { kind: 'own', text: words.card.accepted(row.title, row.version), card: id, auto: true })
      toCard(id)
    },
    /** Aus der Reihe zur Karte im Verlauf. */
    goTo(id: string): void {
      if (prototype(id)) return void (viewed.value = id)
      viewed.value = undefined
      toCard(id, true)
    }
  }
}
