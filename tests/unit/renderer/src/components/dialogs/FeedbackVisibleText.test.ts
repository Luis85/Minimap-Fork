/** Sichtbarer Wortlaut und mögliche GitHub-Erwähnungen in Feedback (release/08). */
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import FeedbackVisibleText from '@src/renderer/src/components/dialogs/FeedbackVisibleText.vue'
import { hasFeedbackMention, hasHiddenFeedbackCharacters } from '@src/renderer/src/frame/feedback-visible'
import { FEEDBACK_LIMITS } from '@src/shared/feedback'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'

afterEach(unmountLeftovers)

const plain = '  Grüße aus Ko\u0308ln 😃\r\n\n<!-- wörtlicher Text -->\n<img src=x onerror=alert(1)>  '
const hidden = '\u202E\u202C\u2066\u200F\u061C\u001B\u0085\t\u200B\u200D\u00AD\uFE0F\u{E0100}\u00A0\u202F\u2800'
const visible =
  '⟦U+202E U+202C U+2066 U+200F U+061C U+001B U+0085 U+0009 U+200B U+200D U+00AD U+FE0F U+E0100 U+00A0 U+202F U+2800⟧'

it.each(['h2', 'pre'])('erhält in %s den Wortlaut mit Umbrüchen und zeigt Kommentare und HTML als Text', (tag) => {
  const Host = defineComponent(() => () => h(tag, [h(FeedbackVisibleText, { text: plain })]))
  const { wrapper } = mountWithApp(Host)

  expect(wrapper.get(tag).element.textContent).toBe(plain)
  expect(wrapper.find('img').exists()).toBe(false)
  expect(wrapper.find('bdi').exists()).toBe(false)
  expect(hasHiddenFeedbackCharacters(plain)).toBe(false)
})

it('trennt Zeichen ohne eigenen sichtbaren Wortlaut mit einzeln lesbaren Codepunkten ab', async () => {
  const { wrapper } = mountWithApp(FeedbackVisibleText, { props: { text: `vor${hidden}nach\nKo\u0308ln` } })

  expect(wrapper.element.textContent).toBe(`vor${visible}nach\nKo\u0308ln`)
  expect(wrapper.get('bdi').attributes('dir')).toBe('ltr')
  expect(wrapper.get('bdi').text()).toBe(visible)
  expect(hasHiddenFeedbackCharacters(hidden)).toBe(true)
  expect(hasHiddenFeedbackCharacters(plain)).toBe(false)

  await wrapper.setProps({ text: plain })
  expect(wrapper.element.textContent).toBe(plain)
  expect(wrapper.find('bdi').exists()).toBe(false)
})

it('unterscheidet eine wortwörtlich geschriebene Markierung von einem sichtbaren Codepunkt', () => {
  const { wrapper } = mountWithApp(FeedbackVisibleText, { props: { text: '⟦U+200B⟧\u200B' } })

  expect(wrapper.element.textContent).toBe('⟦⟦U+200B⟧⟦U+200B⟧')
  expect(wrapper.findAll('bdi')).toHaveLength(1)
  expect(wrapper.get('bdi').text()).toBe('⟦U+200B⟧')
})

it('zeigt eine Folge gleicher unsichtbarer Zeichen an der Längengrenze mit genauer Anzahl', () => {
  const text = '\u202E'.repeat(FEEDBACK_LIMITS.body)
  const { wrapper } = mountWithApp(FeedbackVisibleText, { props: { text } })

  expect(wrapper.element.textContent).toBe(`⟦U+202E ×${FEEDBACK_LIMITS.body}⟧`)
  expect(wrapper.findAll('bdi')).toHaveLength(1)
})

it('begrenzt auch bei abwechselnd sichtbaren und unsichtbaren Zeichen die DOM-Knoten', () => {
  const pairs = FEEDBACK_LIMITS.body / 2
  const text = 'a\u200B'.repeat(pairs)
  const { wrapper } = mountWithApp(FeedbackVisibleText, { props: { text } })

  expect(wrapper.element.textContent).toBe('a⟦U+200B⟧'.repeat(pairs))
  expect(wrapper.element.childNodes.length).toBeLessThan(1024)
})

it('unterscheidet eine geschriebene Markierung auch bei vielen Markergruppen', () => {
  const { wrapper } = mountWithApp(FeedbackVisibleText, { props: { text: '⟦U+200B⟧ ' + 'a\u200B'.repeat(1000) } })

  expect(wrapper.element.textContent).toBe('⟦⟦U+200B⟧ ' + 'a⟦U+200B⟧'.repeat(1000))
})

describe('mögliche GitHub-Erwähnungen', () => {
  it('erkennt die Grenze einer längeren Hervorhebung vor oder nach dem Konto', () => {
    for (const text of ['_Bitte @lea_', '__Frage an @lea__', '_@lea bitte_', '__@lea bitte__']) {
      expect(hasFeedbackMention(text), text).toBe(true)
    }
    for (const text of ['mail_@lea', 'mail__@lea', '@lea__weiter']) {
      expect(hasFeedbackMention(text), text).toBe(false)
    }
  })

  it.each(['@anna', 'Hallo, (@Ada-Lovelace)!', 'Siehe „@org/release-team“.', '\n@a, @b', 'mail@example.org, @hilfe'])(
    'erkennt %s an Wortgrenzen',
    (text) => expect(hasFeedbackMention(text)).toBe(true)
  )

  it.each(['@octo_corp', '@lea_weiter', '@name_weiter', '@octo_corp/release-team'])(
    'erkennt %s mit einem inneren Unterstrich im Kontonamen',
    (text) => expect(hasFeedbackMention(text)).toBe(true)
  )

  it.each(['_@lea_', '__@lea__', '_@lea_weiter_'])('erkennt Markdown-Erwähnung %s', (text) => {
    expect(hasFeedbackMention(text)).toBe(true)
  })

  it.each([
    'mail@example.org',
    'mail@octo_corp.example',
    '_@example.org',
    'wort_@lea_',
    'wort_@lea_weiter',
    '__@lea_',
    '_@lea__',
    '_@name_weiter',
    '__@lea_weiter',
    '@lea_',
    'vor.name+tag@example.org',
    'name+@example.org',
    'mail@localhost',
    'Grüße@name',
    'na\u0308@name',
    '@',
    '@@name',
    '@ä',
    '@nameé',
    '@a--b',
    '@' + 'a'.repeat(40),
    '@org/',
    '@org/team/anders'
  ])('wertet %s als Text ohne Erwähnung', (text) => expect(hasFeedbackMention(text)).toBe(false))

  it('zählt den inneren Unterstrich zur Grenze von 39 Zeichen im Kontonamen', () => {
    expect(hasFeedbackMention('@' + 'a'.repeat(37) + '_b')).toBe(true)
    expect(hasFeedbackMention('@' + 'a'.repeat(38) + '_b')).toBe(false)
  })

  it('findet die Erwähnung nach langem Adresstext und überspringt einen überlangen Namen', () => {
    const addresses = 'x@beispiel.org '.repeat(4400)
    expect(hasFeedbackMention(addresses + '@' + 'a'.repeat(FEEDBACK_LIMITS.body))).toBe(false)
    expect(hasFeedbackMention(addresses + '@org/hilfe')).toBe(true)
  })
})
