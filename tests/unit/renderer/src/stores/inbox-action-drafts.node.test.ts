import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it } from 'vitest'
import { useInboxActionDrafts } from '@src/renderer/src/stores/inbox-action-drafts'

beforeEach(() => setActivePinia(createPinia()))

it('verwirft eine gemerkte Wahl, sobald an ihrer Stelle ein anderer Text steht, und behält die Notiz', () => {
  const { note, option } = useInboxActionDrafts().question('frage', 'answer')
  let options = ['A', 'B']
  const chosen = () => option(() => options).value
  option(() => options).value = 0
  note.value = 'Warum'
  expect(chosen()).toBe(0)
  options = ['Alles löschen', 'A', 'B']
  expect(chosen()).toBeUndefined()
  expect(note.value).toBe('Warum')
})

it('behält die eigene Antwort, auch wenn Optionen dazukommen', () => {
  const { option } = useInboxActionDrafts().question('frage', 'answer')
  option(() => ['A', 'B']).value = 2
  expect(option(() => ['A', 'B', 'C']).value).toBe(3)
  option(() => ['A']).value = undefined
  expect(option(() => ['A']).value).toBeUndefined()
})
