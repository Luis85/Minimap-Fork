import { flushPromises } from '@vue/test-utils'
import { expect, it, onTestFinished } from 'vitest'
import GitRequirement from '@src/renderer/src/components/setup/GitRequirement.vue'
import type { GitRequirement as Requirement } from '@src/shared/git/git-requirement'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const ID = 'git.watch-requirement'
const ready = { state: 'ready', file: '/bin/git', version: '2.45.0' } as const
const tooOld: Requirement = { installation: { ...ready, state: 'too-old', version: '2.44.0' }, repository: 'unchecked' }

/** Montiert die Anzeige; `answers` gibt je Abonnement seinen Stand, der letzte bleibt. */
async function shown(project: boolean, ...answers: Requirement[]) {
  const api = createFakeApi()
  const asked: unknown[] = []
  api.streams.stream(ID, (input) => {
    asked.push(input)
    return (answers.length > 1 ? answers.shift() : answers[0])!
  })
  const { wrapper } = mountWithApp(GitRequirement, { props: { project }, api })
  onTestFinished(() => wrapper.unmount())
  await flushPromises()
  return { wrapper, streams: api.streams, asked }
}

it('erklärt die Mindestversion, prüft erneut und lässt das Projekt bei Erfolg frei', async () => {
  const { wrapper, streams, asked } = await shown(true, tooOld, { installation: ready, repository: 'no-repo' })
  expect(wrapper.text()).toContain('2.45')
  expect(wrapper.text()).toContain('2.44.0')
  expect(wrapper.text()).toContain('/bin/git')
  expect(wrapper.text()).toContain('git-scm.com')
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(asked).toEqual([{ refresh: false }, { refresh: true }])
  expect(wrapper.find('section').exists()).toBe(false)
  // Das erneute Prüfen löst das alte Abonnement ab.
  expect(streams.open(ID)).toEqual([{ refresh: true }])
})

it('nennt auf der Startseite Programm und Version, bei fremdem Eigentümer den Vertrauensfehler', async () => {
  const { wrapper } = await shown(false, { installation: ready, repository: 'untrusted' })
  expect(wrapper.text()).toContain('Git bereit')
  expect(wrapper.text()).toContain('/bin/git')
  expect(wrapper.text()).toContain('vertraut diesem Repository nicht')
  expect(wrapper.text()).not.toContain('safe.directory')
})

it('zeigt eine geänderte Installation, ohne dass jemand fragt (git/08)', async () => {
  const { wrapper, streams, asked } = await shown(true, { installation: ready, repository: 'ready' })
  expect(wrapper.find('section').exists()).toBe(false)
  streams.change(ID, tooOld)
  await flushPromises()
  expect(wrapper.text()).toContain('2.44.0')
  expect(asked).toHaveLength(1)
})

it('bestellt den Strom ab, wenn die Anzeige geht', async () => {
  const { wrapper, streams } = await shown(true, tooOld)
  wrapper.unmount()
  await flushPromises()
  expect(streams.open(ID)).toEqual([])
})
