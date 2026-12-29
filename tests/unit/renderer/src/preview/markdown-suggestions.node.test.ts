import { CompletionContext, type CompletionResult } from '@codemirror/autocomplete'
import { markdown } from '@codemirror/lang-markdown'
import { EditorState } from '@codemirror/state'
import { expect, it } from 'vitest'
import { linkCompletions } from '@src/renderer/src/preview/markdown-suggestions'

// Der Editor liest ein langes Dokument in Stücken. Der Baum endet dann vor dem Ende, bis er nachgelesen hat (testarchitektur/117).
it('nennt auch Überschriften, die der Editor noch nicht gelesen hat', async () => {
  const doc = `# Oben\n\n${'Ein *Absatz* mit Text.\n\n'.repeat(400)}## Ganz unten\n\n[](#`
  const state = EditorState.create({ doc, extensions: [markdown()] })
  const complete = linkCompletions({ path: () => 'docs/Index.md', read: async () => undefined, blocked: () => {} })
  const found = (await complete(new CompletionContext(state, doc.length, true))) as CompletionResult
  expect(found.options.map(({ label }) => label)).toEqual(['oben', 'ganz-unten'])
})
