import { defineStore } from 'pinia'
import { computed, shallowReactive } from 'vue'
import type { JobAction } from '../../../shared/agent-inbox/jobs'
import type { QuestionAction } from '../../../shared/agent-inbox/questions'

type Choice = Exclude<JobAction['kind'], 'resolve'> | 'again'
type Draft = { note: string; option: PickedOption | undefined; recipient: string; inform: boolean; choice: Choice }

/** Die gewählte Option mit ihrem Text: Ändert sich die Liste, darf die Wahl nie auf etwas anderes zeigen. Ohne Text ist es die eigene Antwort. */
type PickedOption = { at: number; text: string | undefined }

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
      option(options: () => readonly string[]) {
        const picked = field('option', undefined)
        return computed({
          get() {
            if (!picked.value) return undefined
            const { at, text } = picked.value
            if (text === undefined) return options().length
            return options()[at] === text ? at : undefined
          },
          set: (at: number | undefined) => {
            picked.value = at === undefined ? undefined : { at, text: options()[at] }
          }
        })
      },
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

  function job(id: string) {
    const key = 'job:' + id
    return { ...fields(key), clear: () => values.delete(key) }
  }
  return { values, question, accepted, job }
})
