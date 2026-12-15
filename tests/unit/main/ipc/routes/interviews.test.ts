import { expect, it } from 'vitest'
import * as v from 'valibot'
import { interviewState } from '@src/shared/contract/interviews'

const empty = { interviews: [], defaultActor: 'alex', initiative: { alex: 'active', robin: 'active', sam: 'note' } }
it('prüft Actor und Eigeninitiative und lehnt fremde Felder ab', () => {
  expect(v.is(interviewState, empty)).toBe(true)
  expect(v.is(interviewState, { ...empty, defaultActor: 'unknown' })).toBe(false)
  expect(v.is(interviewState, { ...empty, approved: true })).toBe(false)
})
