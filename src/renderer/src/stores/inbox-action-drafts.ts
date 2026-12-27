import { defineStore } from 'pinia'
import { computed, shallowReactive } from 'vue'
import type { JobAction } from '../../../shared/agent-inbox/jobs'
import type { InboxSnapshot } from '../../../shared/agent-inbox/model'
import { openQuestions, type QuestionAction } from '../../../shared/agent-inbox/questions'

type Choice = Exclude<JobAction['kind'], 'resolve'> | 'again'
type Draft = { note: string; option: number | undefined; recipient: string; inform: boolean; choice: Choice }

// Ein Verweis kann die Inbox abbauen. Die Entwürfe bleiben im Fenster, getrennt von den gespeicherten Chatentwürfen.
// Bestätigungen gefährlicher Aktionen gelten nur im gerade geöffneten Dialog.
export const useInboxActionDrafts = defineStore('inbox-action-drafts', () => {
  const values = shallowReactive(new Map<string, Partial<Draft>>())

  function fields(key: string) {
    function field<K extends keyof Draft>(name: K, initial: Draft[K]) {
      return computed({
        get: () => values.get(key)?.[name] ?? initial,
        set: (value: Draft[K]) => values.set(key, { ...values.get(key), [name]: value })
      })
    }
    return {
      note: field('note', ''),
      option: field('option', undefined),
      recipient: (initial: string) => field('recipient', initial),
      inform: field('inform', true),
      choice: (initial: Choice) => field('choice', initial)
    }
  }

  function question(id: string, kind: QuestionAction['action']['kind']) {
    return fields(kind + ':' + id)
  }
  function accepted(id: string, kind: QuestionAction['action']['kind']) {
    if (kind === 'advice') values.delete('advice:' + id)
    else for (const action of ['answer', 'dismiss', 'advice', 'forward']) values.delete(action + ':' + id)
  }

  // Auch eine Antwort in einem anderen Fenster erledigt die Frage. Fehlt der Chat im
  // aktuellen Stand, etwa bei einem Lesefehler, ist damit noch keine Frage erledigt.
  function pruneQuestions(threads: InboxSnapshot['threads']) {
    if (!values.size) return
    const ids = new Set<string>()
    for (const key of values.keys()) if (!key.startsWith('job:')) ids.add(key.slice(key.indexOf(':') + 1))
    if (!ids.size) return
    for (const { messages } of threads) {
      const known = messages.filter((message) => ids.has(message.id))
      if (!known.length) continue
      const open = new Set(openQuestions(messages).map((question) => question.id))
      for (const { id } of known) if (!open.has(id)) accepted(id, 'answer')
    }
  }

  function job(id: string) {
    const key = 'job:' + id
    return { ...fields(key), clear: () => values.delete(key) }
  }
  return { values, question, accepted, pruneQuestions, job }
})
