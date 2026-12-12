import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import MarkdownView from '@src/renderer/src/components/preview/MarkdownView.vue'
import { renderMessageMarkdown } from '@src/renderer/src/preview/markdown'
import { runJob } from '@src/renderer/src/preview/run-job'

const text = '# Titel\n\n<script>fremd()</script>\n\n[Datei](andere.md)\n\n~~~ts\nconst x = 1\n~~~'

describe('Markdown je Ansicht', () => {
  it.each([
    { profile: 'file', path: 'docs/seite.md', editable: true, local: true },
    { profile: 'file', path: undefined, editable: false, local: false },
    { profile: 'chat', path: undefined, editable: false, local: false },
    { profile: 'ticket', path: 'issues/1.md', editable: false, local: true },
    { profile: 'canvas', path: 'docs/karte.md', editable: false, local: true },
    { profile: 'canvas', path: undefined, editable: false, local: false },
    { profile: 'inbox', path: undefined, editable: false, local: false }
  ] as const)('schützt $profile mit Pfad $path', async ({ profile, path, editable, local }) => {
    const html =
      profile === 'inbox'
        ? renderMessageMarkdown(text, 'de')
        : profile === 'file'
          ? (await runJob({ kind: 'markdown', profile, text, uiLanguage: 'de' })).html
          : (await runJob({ kind: 'markdowns', profile, texts: [text], uiLanguage: 'de' })).htmls?.[0]
    const { wrapper, api } = mountWithApp(MarkdownView, {
      props: { html: html!, context: { profile, path, editable: true } }
    })
    const article = wrapper.get('article')
    expect(article.attributes('data-profile')).toBe(profile)
    expect(article.attributes('data-editable')).toBe(String(editable))
    expect(article.attributes('data-local')).toBe(String(local))
    expect(article.find('script').exists()).toBe(false)
    expect(article.text()).toContain('<script>fremd()</script>')
    expect(article.get('pre').classes().includes('shiki')).toBe(profile !== 'inbox')
    await article.get('a').trigger('click')
    expect(api.app.openExternal).not.toHaveBeenCalled()
  })

  it('zeigt die Eigenschaften einer Ticketkopie ohne den Quellbezug der bearbeitbaren Datei', async () => {
    const result = await runJob({
      kind: 'markdown',
      profile: 'ticket',
      text: '---\ntitel: Inhalt\n---\n# Titel',
      uiLanguage: 'de'
    })
    expect(result.html).toContain('class="properties"')
    expect(result.blocks).toBeUndefined()
    expect(result.html).not.toContain('data-source-block')
  })
})
