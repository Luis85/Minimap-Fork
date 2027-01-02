/** Speichern, Löschen und lokale Fassungen für eine Umgebung ohne Fenster (dateien/94). */
import { is } from 'valibot'
import { isOwner } from '../../shared/agent-api/caller'
import { markdownPath } from '../../shared/markdown-draft'
import type { SettingValue } from '../../shared/settings'
import { projectFileView } from '../ports/data-folder'
import type { EditorProfile } from '../ports/editor-profile'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { FileWriting } from '../ports/file-writing'
import { deleteEntries, type DeleteOps } from './delete'
import { exportDiagram } from './export-diagram'
import { createMarkdownHistory } from './markdown-history'
import { saveReviewNote } from './review-notes'
import { saveFile } from './save'
import { saveDocumentImage } from './save-document-image'
import { checkWrite } from './write-access'

interface WritingParts extends Pick<DeleteOps, 'trash' | 'log'> {
  files: EnvironmentFiles
  editor: Pick<EditorProfile, 'history' | 'confirmations' | 'confirm'>
  settings: { get(key: 'markdownHistory'): SettingValue<'markdownHistory'> }
}

export function createFileWriting(parts: WritingParts): FileWriting {
  const history = createMarkdownHistory(parts.editor.history, () => {
    const policy = parts.settings.get('markdownHistory')
    return { ...policy, bytes: policy.mib * 1024 * 1024 }
  })
  return (root, caller, signal) => {
    const files = projectFileView(parts.files, caller)
    const owner = isOwner(caller)
    const check = owner ? undefined : checkWrite(files, root, caller, signal)
    return {
      async save({ path, text, expectedHash, overwrite }) {
        const denied = await check?.(path)
        signal?.throwIfAborted()
        if (denied) return denied
        return saveFile(
          files,
          root,
          path,
          text,
          expectedHash,
          overwrite,
          is(markdownPath, path) ? (previous) => history.automatic(root, path, previous) : undefined
        )
      },
      async markdownHistory(request) {
        const denied = await check?.(request.path)
        signal?.throwIfAborted()
        return denied ?? history.run(root, request)
      },
      async saveDocumentImage(request) {
        return (await check?.(request.path)) ?? saveDocumentImage(files, root, request, check, signal)
      },
      async exportDiagram(request) {
        return (await check?.(request.path)) ?? exportDiagram(files, root, request, check, signal)
      },
      saveReviewNote(change) {
        const actor = owner || caller.kind === 'external' ? 'user' : 'agent'
        return saveReviewNote({ files, editor: parts.editor, check, signal }, root, change, actor)
      },
      async delete({ paths, permanent }) {
        if (check)
          for (const path of paths) {
            const denied = await check(path, true)
            signal?.throwIfAborted()
            if (denied) return denied
          }
        return deleteEntries(root, paths, permanent, { files, trash: parts.trash, log: parts.log, signal })
      }
    }
  }
}
