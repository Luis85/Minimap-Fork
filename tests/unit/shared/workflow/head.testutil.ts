/**
 * Die Schreiber des Kopfs für Tests, in denen nichts abgelehnt wird: Sie geben den Text heraus. Eine Ablehnung
 * (`HeadRefused`, workflow-board/92) lässt den Test scheitern; geprüft wird sie in `head-fields.test.ts`.
 */
import * as epics from '@src/shared/workflow/epics'
import * as featureMarks from '@src/shared/workflow/feature-marks'
import * as head from '@src/shared/workflow/head'
import type { HeadRefused } from '@src/shared/workflow/head'
import * as markdown from '@src/shared/workflow/markdown'

/** Ein Schreiber, der den Text herausgibt oder bei einer Ablehnung wirft. */
export const written =
  <A extends unknown[], R>(write: (...input: A) => R) =>
  (...input: A): Exclude<R, HeadRefused> => {
    const result = write(...input)
    if (typeof result === 'object') throw new Error(`abgelehnt: ${JSON.stringify(result)}`)
    return result as Exclude<R, HeadRefused>
  }

export const featureSpecMarkdown = written(epics.featureSpecMarkdown)
export const setSpecEpic = written(epics.setSpecEpic)
export const markedSpec = written(featureMarks.markedSpec)
export const setSpecMark = written(featureMarks.setSpecMark)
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
