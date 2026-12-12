import { EditorState } from '@codemirror/state'
import {
  EditorView,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  rectangularSelection,
  drawSelection
} from '@codemirror/view'
import { markdown } from '@codemirror/lang-markdown'
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import {
  indentOnInput,
  bracketMatching,
  foldGutter,
  foldKeymap,
  syntaxHighlighting,
  defaultHighlightStyle
} from '@codemirror/language'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search'
import type { LineTarget } from './line-target'

/** Auch in der geteilten Ansicht verwendbar, ohne Zugriff auf Dateien oder Fenster. */
export function markdownExtensions() {
  return [
    markdown(),
    lineNumbers(),
    highlightActiveLine(),
    highlightActiveLineGutter(),
    EditorView.lineWrapping,
    EditorState.allowMultipleSelections.of(true),
    drawSelection(),
    rectangularSelection(),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    foldGutter(),
    history(),
    highlightSelectionMatches(),
    syntaxHighlighting(defaultHighlightStyle),
    keymap.of([
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...historyKeymap,
      ...searchKeymap,
      ...foldKeymap,
      indentWithTab
    ])
  ]
}

export function placeSelection(view: EditorView, target: LineTarget): void {
  const doc = view.state.doc
  const at = (line: number) => doc.line(Math.max(1, Math.min(doc.lines, line)))
  const line = at(target.line)
  const anchor = Math.min(line.to, line.from + Math.max(0, (target.column ?? 1) - 1))
  const head = target.endLine ? at(target.endLine).to : anchor
  view.dispatch({ selection: { anchor, head }, effects: EditorView.scrollIntoView(anchor, { y: 'center' }) })
  if (!target.background) view.focus()
}
