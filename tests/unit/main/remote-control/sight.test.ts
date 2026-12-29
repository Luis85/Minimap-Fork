/** Die am Handy offene Session, vom Weg des Servers bis zu dem, was ein Agent davon liest (remote-control/252). */
import { expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { computer, root, route } from './computer'

it('kommt über den Server an und gilt nur für Agenten desselben Projekts', async () => {
  const { chat, phones, sessions } = await computer()
  const { rows } = await route(chat)
  const [row] = await rows()
  const [own] = sessions.overview.list(root).sessions
  expect(await chat.show({ shown: true, session: row!.id, step: 1 })).toBe(true)
  expect(await phones.phonesFor(root)).toMatchObject([
    { place: 'phone', subject: { kind: 'session', sessionId: own!.id, title: row!.title } }
  ])
  expect(await phones.phonesFor(absolutePath('/other'))).toMatchObject([{ subject: { kind: 'other-project' } }])
})

it('endet mit der Freigabe', async () => {
  const { chat, phones, shares } = await computer()
  const [row] = await chat.list()
  await chat.show({ shown: true, session: row!.id, step: 1 })
  await shares.change({ enabled: false })
  expect(JSON.stringify(await phones.phonesFor(root))).not.toContain('sessionId')
})
