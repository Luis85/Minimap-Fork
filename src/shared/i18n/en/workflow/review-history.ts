import type { Messages } from '../../de'
export const reviewHistory: Messages['workflow']['reviewHistory'] = {
  title: 'Local retrospective · last four weeks',
  enable: 'Record review events locally for this folder',
  privacy: 'Event type, time and ticket pseudonym only',
  failed: 'Retrospective unavailable. Settings could not be confirmed.',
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
