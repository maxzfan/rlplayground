import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
} from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands'
import { python } from '@codemirror/lang-python'
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language'
import { tags } from '@lezer/highlight'
export function editor(parent, doc, change, run) {
  return new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        python(),
        history(),
        lineNumbers(),
        highlightActiveLine(),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'Python program' }),
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              run()
              return true
            },
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) change(update.state.doc.toString())
        }),
        syntaxHighlighting(
          HighlightStyle.define([
            { tag: tags.keyword, color: '#c5a9ff' },
            { tag: tags.number, color: '#ffcb85' },
            { tag: tags.comment, color: '#9caac8' },
            { tag: tags.string, color: '#79e3bd' },
            { tag: tags.function(tags.variableName), color: '#88ceff' },
          ]),
        ),
        EditorView.theme(
          {
            '&': { background: '#192039', color: '#f3f5ff', fontSize: '14px' },
            '.cm-content': { padding: '13px 6px', caretColor: 'white' },
            '.cm-gutters': {
              background: 'transparent',
              color: '#8696b8',
              border: 'none',
              paddingLeft: '8px',
            },
            '.cm-scroller': {
              lineHeight: '1.75',
              fontFamily: 'Menlo,Consolas,monospace',
            },
            '.cm-activeLine': { background: '#ffffff09' },
            '.cm-cursor': { borderLeftColor: 'white' },
          },
          { dark: true },
        ),
      ],
    }),
  })
}
