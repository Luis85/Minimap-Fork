import type { remoteWake as german } from '../de/remote-wake'

export const remoteWake: typeof german = {
  title: 'Wake on change',
  file: 'File in the project',
  text: 'Message',
  on: 'Wake',
  off: 'Stop waking',
  active: 'Wakes on its own',
  halted: 'Waking on hold',
  reason: {
    limit: 'Woken five times in a row',
    run: 'Last prompt did not finish',
    day: 'Woken 30 times in 24 hours',
    right: 'The device lacks permission for approvals'
  },
  daily: 'Wake daily',
  time: 'Time',
  again: (time) => `Once, ${time}`,
  events: 'Wake by the agent',
  none: 'None',
  fileChanged: 'File changed',
  allLinks: 'All links',
  received: 'Event received',
  receivedMany: (count) => `${count} events received`,
  wokenDaily: 'Woken daily',
  wokenAgain: 'Follow-up',
  wokenAnswer: 'Question answered',
  ask: {
    chat: (when) => `Wake this chat ${when}?`,
    on: (what) => `Wake this chat on “${what}”?`,
    branch: (branch) => `when the branch “${branch}” gets new commits`,
    allLinks: 'Wake this chat for news about all its links, later ones too?',
    oneLink: 'Wake this chat for news about this link?',
    file: (file) => `Wake this chat when “${file}” changes?`,
    again: (time, reason) => `Wake this chat ${time}?\n“${reason}”`,
    when: {
      'pull-requests.commit-pushed': (pull) => `when ${pull} gets a new commit`,
      'pull-requests.ready-for-review': (pull) => `when ${pull} is ready for review`,
      'pull-requests.converted-to-draft': (pull) => `when ${pull} is a draft again`,
      'pull-requests.check-failed': (pull) => `as soon as a check of ${pull} fails`,
      'pull-requests.checks-finished': (pull) => `when the checks of ${pull} have finished`,
      'pull-requests.review-submitted': (pull) => `when ${pull} gets a review`,
      'pull-requests.review-requested': (pull) => `when a review of ${pull} is requested`,
      'pull-requests.comment-added': (pull) => `when ${pull} gets a new comment`,
      'pull-requests.conflict-changed': (pull) => `when a conflict of ${pull} arises or is resolved`,
      'pull-requests.merged': (pull) => `when ${pull} is merged`,
      'pull-requests.closed': (pull) => `when ${pull} is closed without a merge`,
      'pull-requests.label-removed': (pull) => `when ${pull} loses a label`
    }
  },
  once: 'Once',
  until: (time) => `Until ${time}`,
  end: (what) => `End: ${what}`,
  endAll: 'End all',
  forbid: 'No longer allow',
  allow: 'Allow'
}
