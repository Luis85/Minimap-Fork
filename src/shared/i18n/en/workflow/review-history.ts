import type { Messages } from '../../de'
export const reviewHistory: Messages['workflow']['reviewHistory'] = {
  title: 'Local retrospective · last four weeks',
  enable: 'Record review events locally for this folder',
  privacy: 'Only event type, time and ticket pseudonym. Turning this off deletes the statistics for this folder.',
  failed: 'Retrospective unavailable. Settings could not be confirmed.',
  notDeleted: 'Recording off. Retrospective not deleted yet.',
  stop: 'Stop recording and delete retrospective',
  retry: 'Reload',
  log: 'Events',
  kind: {
    objection: 'Objections and returns',
    finding: 'Independent review recommending a return',
    repeat: 'Manually started reruns',
    reopened: 'Reopened'
  }
}
