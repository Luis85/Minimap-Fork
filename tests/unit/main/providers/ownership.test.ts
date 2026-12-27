import { assert, expect, it } from 'vitest'
import { createSessionOwnership } from '@src/main/providers'
import { sid } from '@tests/fakes/session-id'

const alias = { provider: 'local', instance: 'a', scope: 'shared', account: 'one', thread: '42' }
const a = sid('a')
const b = sid('b')

it('sperrt dieselbe Session und denselben Thread auch über verschiedene Profile', () => {
  const ownership = createSessionOwnership()
  const first = ownership.reserve(a, 'test', alias)
  assert(first)
  expect(ownership.reserve(a, 'test')).toBeUndefined()
  const other = { ...alias, instance: 'b' }
  expect(ownership.reserve(b, 'test', other)).toBeUndefined()
  first.release(false)
  expect(ownership.reserve(b, 'test', other)).toBeUndefined()
  first.release(true)
  const next = ownership.reserve(b, 'test', other)
  assert(next)
  first.release(true)
  expect(ownership.reserve(a, 'test', alias)).toBeUndefined()
  expect(ownership.reserve(b, 'test')).toBeUndefined()
  next.release(true)
  expect(ownership.reserve(a, 'test', alias)).toBeDefined()
})

it('trennt verschiedene Speicher, Konten, Anbieter und App-Instanzen', () => {
  const ownership = createSessionOwnership()
  expect(ownership.reserve(a, 'test', alias)).toBeDefined()
  expect(createSessionOwnership().reserve(a, 'test', alias)).toBeDefined()
  for (const field of ['scope', 'account', 'provider', 'thread']) {
    expect(ownership.reserve(sid(field), 'test', { ...alias, [field]: 'other' })).toBeDefined()
  }
})
