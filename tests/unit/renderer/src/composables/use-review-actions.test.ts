import { createPinia, setActivePinia } from 'pinia'
import { effectScope, reactive } from 'vue'
import { beforeEach, expect, it } from 'vitest'
import { useReviewActions, type ReviewContext } from '@src/renderer/src/composables/use-review-actions'

beforeEach(() => setActivePinia(createPinia()))

it('gilt als ladend, solange der Worktree oder die Entscheidungen zu zusätzlichen Dateien laden', async () => {
  const context = reactive({ decision: { reasons: [] }, changes: {}, extras: { loading: true } })
  const { settling, settled } = effectScope().run(() => useReviewActions(context as unknown as ReviewContext))!
  expect(settling.value).toBe(true)
  const waited = settled()
  context.extras.loading = false
  await waited
  expect(settling.value).toBe(false)
})
