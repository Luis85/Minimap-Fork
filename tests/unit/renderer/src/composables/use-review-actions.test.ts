import { createPinia, setActivePinia } from 'pinia'
import { reactive } from 'vue'
import { beforeEach, expect, it } from 'vitest'
import { useReviewActions, type ReviewContext } from '@src/renderer/src/composables/use-review-actions'

beforeEach(() => setActivePinia(createPinia()))

it('gilt als ladend, bis die Entscheidungen zu zusätzlichen Dateien da sind, und nur mit einem Stand', () => {
  const context = reactive({
    decision: { reasons: [] },
    changes: { details: undefined as { head: string } | undefined },
    extras: { ready: false }
  })
  const { settling } = useReviewActions(context as unknown as ReviewContext)
  expect(settling.value).toBe(false)
  context.changes.details = { head: 'abc' }
  expect(settling.value).toBe(true)
  context.extras.ready = true
  expect(settling.value).toBe(false)
})
