import { safeParse, type InferOutput } from 'valibot'
import { fileReview, type FileReview, type reviewScope } from '../../shared/git/file-review'
import { asObject } from '../../shared/util/as-object'
import { APP_FILES, type AppData } from '../ports/app-data'

type Scope = InferOutput<typeof reviewScope>
const key = (root: string, scope: Scope) => JSON.stringify([root, scope.ticket, scope.worktree])

/** Nur lokale Lesestände und Kennzeichen, niemals Quelltext oder eine Ticketentscheidung. */
export function fileReviews(data: AppData) {
  const file = APP_FILES.fileReviews
  return {
    read(root: string, scope: Scope) {
      try {
        const result = safeParse(fileReview, asObject(data.read(file))[key(root, scope)])
        return result.success ? result.output : null
      } catch {
        return null
      }
    },
    save(root: string, change: Scope & { state: FileReview }) {
      try {
        data.setKey(file, key(root, change), change.state)
        return true
      } catch {
        return false
      }
    }
  }
}
