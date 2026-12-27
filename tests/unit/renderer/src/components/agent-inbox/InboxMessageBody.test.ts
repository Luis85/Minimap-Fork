import { afterEach, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { message } from '@tests/fakes/inbox-snapshot'
import InboxMessageBody from '@src/renderer/src/components/agent-inbox/InboxMessageBody.vue'
import source from '@src/renderer/src/components/agent-inbox/InboxMessageBody.vue?raw'
import { applyScopedStyle } from '../scoped-style.testutil'

const cleanups: (() => void)[] = []
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
})

it('gestaltet das dargestellte Markdown, in einer Nachricht wie in einer Übergabe (remote-control/04)', () => {
  cleanups.push(applyScopedStyle(InboxMessageBody, source))
  for (const entry of [message(1, { body: 'Eins' }), message(2, { kind: 'handoff', body: '# Ziel\n\nZwei' })]) {
    const { wrapper } = mountWithApp(InboxMessageBody, { props: { message: entry }, attach: true })
    cleanups.push(() => wrapper.unmount())
    const body = wrapper.get('.message-body')
    expect(getComputedStyle(body.element).marginTop).toBe('4px')
    expect(getComputedStyle(body.get('p').element).marginBottom).toBe('0px')
  }
})

it('zeigt Verweise über Abschnittsgrenzen und belässt Quelltext und HTML als Text', () => {
  const body =
    '## **Plan**\n\n[Quelle][doc]\n\n```ts\nconst x = 1\n```\n\n## Ziel\n\n[doc]: ./test.md\n\n<script>alert(1)</script>'
  const { wrapper } = mountWithApp(InboxMessageBody, { props: { message: message(1, { kind: 'handoff', body }) } })
  cleanups.push(() => wrapper.unmount())
  expect(wrapper.get('.handoff details summary').text()).toBe('Plan')
  expect(wrapper.get('.message-body a').text()).toBe('Quelle')
  expect(wrapper.get('.message-body pre code').text()).toContain('const x = 1')
  expect(wrapper.find('script').exists()).toBe(false)
  expect(wrapper.get('.handoff details:last-child pre').text()).toBe(body)
})

it('erhält Typen, Dateinamen und Code auch im Titel einer zusammengeklappten Übergabe', () => {
  const body = '## Map<string, User> in __init__.py\n\n## `<Foo>`\n\n## **Ende**'
  const { wrapper } = mountWithApp(InboxMessageBody, { props: { message: message(1, { kind: 'handoff', body }) } })
  cleanups.push(() => wrapper.unmount())
  expect(wrapper.get('.handoff').attributes('open')).toBeUndefined()
  expect(wrapper.get('.handoff > summary').text()).toContain('Map<string, User> in __init__.py')
  expect(
    wrapper
      .findAll('.handoff details summary')
      .slice(0, 3)
      .map((title) => title.text())
  ).toEqual(['Map<string, User> in __init__.py', '<Foo>', 'Ende'])
  expect(wrapper.find('foo').exists()).toBe(false)
})

it('zeigt im aufgeklappten Modus alle Abschnitte einer Übergabe, den Quelltext erst auf Wunsch', () => {
  const body = '## Plan\n\nA\n\n## Mitte\n\nB\n\n## Ende\n\nC'
  const { wrapper } = mountWithApp(InboxMessageBody, {
    props: { expanded: true, message: message(1, { kind: 'handoff', body }) }
  })
  cleanups.push(() => wrapper.unmount())
  expect(wrapper.get('.handoff').attributes('open')).toBeDefined()
  expect(wrapper.findAll('.handoff details').map((d) => d.attributes('open') !== undefined)).toEqual([
    true,
    true,
    true,
    false
  ])
})
