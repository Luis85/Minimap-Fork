import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ChatMessage from '@src/renderer/src/phone/components/chat/ChatMessage.vue'

enableAutoUnmount(afterEach)

it('zeigt eine Antwort als Markdown, HTML darin als Text', () => {
  const wrapper = mount(ChatMessage, { props: { author: 'Claude', text: '**fett** <img src=x onerror=alert(1)>' } })
  expect(wrapper.get('strong').text()).toBe('fett')
  expect(wrapper.find('img').exists()).toBe(false)
  expect(wrapper.text()).toContain('<img src=x')
})

it('führt nirgendwohin und lädt nichts nach', () => {
  const text = '[Doku](https://example.org/x) ![Bild](https://example.org/b.png)'
  const wrapper = mount(ChatMessage, { props: { author: 'Claude', text } })
  expect(wrapper.find('[href], [src], [data-image-source]').exists()).toBe(false)
  expect(wrapper.text()).toContain('Doku')
})

it('lässt deinen Auftrag im Wortlaut', () => {
  const wrapper = mount(ChatMessage, { props: { text: '# kein Titel\n<b>' } })
  expect(wrapper.find('h1, b').exists()).toBe(false)
  expect(wrapper.get('.text').text()).toBe('# kein Titel\n<b>')
})

it('stellt das Kopieren unter deine Nachricht und ihre Anhänge', () => {
  const wrapper = mount(ChatMessage, { props: { text: 'Los', images: 2, files: ['plan.md'] } })
  const parts = [...wrapper.get('.own').element.children].map(({ className }) => className)
  expect(parts.at(-1)).toContain('under')
  expect(parts.indexOf('text')).toBe(1)
  expect(wrapper.findAll('.own button')).toHaveLength(1)
})

// remote-control/310
describe('Uhrzeit', () => {
  const at = new Date(2026, 11, 4, 14, 5).getTime()
  const seen = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('time [aria-hidden]').map((time) => time.text())
  const heard = (wrapper: ReturnType<typeof mount>) =>
    wrapper.findAll('time .visually-hidden').map((time) => time.text())
  beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 11, 4, 23, 59, 40) }))
  afterEach(() => void vi.useRealTimers())

  it('steht rechts neben dem Namen und bei dir links neben dem Kopieren', () => {
    const answer = mount(ChatMessage, { props: { author: 'Claude', text: 'Gut', at } })
    expect(answer.get('.head').text()).toMatch(/^Claude\s*14:05/)
    const own = mount(ChatMessage, { props: { text: 'Los', at } })
    const [time, copy] = own.get('.under').element.children
    expect(time?.tagName).toBe('TIME')
    expect(copy?.querySelector('button')?.getAttribute('aria-label')).toBe('Text kopieren')
    for (const one of [answer, own]) expect([seen(one), heard(one)]).toEqual([['14:05'], ['04.12.2026, 14:05']])
  })

  it('wird nach Mitternacht zu gestern, dann zum Datum', async () => {
    const wrapper = mount(ChatMessage, { props: { text: 'Los', at } })
    await vi.advanceTimersByTimeAsync(30_000)
    expect(seen(wrapper)).toEqual(['gestern 14:05'])
    await vi.advanceTimersByTimeAsync(24 * 3_600_000)
    expect(seen(wrapper)).toEqual(['4. Dez. 14:05'])
  })

  it('ist bei weiteren Antworten nur zu hören und fehlt ohne Angabe ganz', () => {
    const next = mount(ChatMessage, { props: { author: 'Claude', text: 'Gut', follows: true, at } })
    expect([seen(next), heard(next)]).toEqual([[], ['04.12.2026, 14:05']])
    for (const props of [{ text: 'Los' }, { text: 'Los', waits: true }, { author: 'Claude', text: 'Gut' }])
      expect(mount(ChatMessage, { props }).find('time').exists()).toBe(false)
  })
})
