/**
 * Die Schreiber des Kopfs für Tests, in denen nichts abgelehnt wird: Sie geben den Text heraus. Eine Ablehnung
 * (`HeadRefused`, workflow-board/92) lässt den Test scheitern; geprüft wird sie in `head-fields.test.ts`.
 */
import * as specWrite from '@src/shared/workflow/spec-write'
import * as head from '@src/shared/workflow/head'
import type { HeadRefused } from '@src/shared/workflow/head-lines'
import * as markdown from '@src/shared/workflow/markdown'

/** Ein Schreiber, der den Text herausgibt oder bei einer Ablehnung wirft. */
export const written =
  <A extends unknown[], R>(write: (...input: A) => R) =>
  (...input: A): Exclude<R, HeadRefused> => {
    const result = write(...input)
    if (typeof result === 'object') throw new Error(`abgelehnt: ${JSON.stringify(result)}`)
    return result as Exclude<R, HeadRefused>
  }

export const featureSpecMarkdown = written(specWrite.featureSpecMarkdown)
export const setSpecEpic = written(specWrite.setSpecEpic)
export const markedSpec = written(specWrite.markedSpec)
export const setSpecMark = written(specWrite.setSpecMark)
export const removeField = written(head.removeField)
export const setField = written(head.setField)
export const appendComment = written(markdown.appendComment)
export const archiveTicket = written(markdown.archiveTicket)
export const changeStatus = written(markdown.changeStatus)
export const editFeatureSpec = written(markdown.editFeatureSpec)
export const reopenTicket = written(markdown.reopenTicket)
export const resolveTicket = written(markdown.resolveTicket)
export const restoreTicket = written(markdown.restoreTicket)
export const reviveTicket = written(markdown.reviveTicket)
export const setStatus = written(markdown.setStatus)
export const setSunset = written(markdown.setSunset)
export const sunsetTicket = written(markdown.sunsetTicket)
