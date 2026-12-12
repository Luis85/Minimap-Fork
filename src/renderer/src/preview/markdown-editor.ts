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
import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  syntaxHighlighting,
  defaultHighlightStyle
} from '@codemirror/language'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search'
import type { LineTarget } from './line-target'

/** Auch in der geteilten Ansicht verwendbar, ohne Zugriff auf Dateien oder Fenster. */
export function markdownExtensions() {
  return [
    markdown({ base: markdownLanguage, addKeymap: false, pasteURLAsLink: false }),
    lineNumbers(),
    highlightActiveLine(),
    highlightActiveLineGutter(),
    EditorView.lineWrapping,
    EditorState.allowMultipleSelections.of(true),
    drawSelection(),
    rectangularSelection(),
    bracketMatching(),
    foldGutter(),
    history(),
    highlightSelectionMatches(),
    syntaxHighlighting(defaultHighlightStyle),
    keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, ...foldKeymap])
  ]
}

export function placeSelection(view: EditorView, target: LineTarget): void {
  const doc = view.state.doc
  const at = (line: number) => doc.line(Math.max(1, Math.min(doc.lines, line)))
  const line = at(target.line)
  const anchor = target.offsets
    ? Math.min(doc.length, target.offsets.start)
    : Math.min(line.to, line.from + Math.max(0, (target.column ?? 1) - 1))
  const head = target.offsets
    ? Math.min(doc.length, target.offsets.end)
    : target.endLine
      ? at(target.endLine).to
      : anchor
  view.dispatch({ selection: { anchor, head }, effects: EditorView.scrollIntoView(anchor, { y: 'center' }) })
  if (!target.background) view.focus()
}
