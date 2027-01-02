/** Was der Rechner über die Handlungen eines gekoppelten Geräts zeigt (agenten-zugriff/62). */
export const remoteActivity = {
  lastSeen: 'Last seen',
  lastAction: 'Last successful action',
  recentActions: 'Recent actions',
  activitySession: 'Session',
  multipleActivitySessions: 'Multiple sessions',
  noActivitySession: 'No session',
  activityCount: (count: number) => `${count} times`,
  activityResult: { ok: 'Completed', expired: 'Expired', denied: 'Rejected', failed: 'Failed' },
  activityOperation: {
    'sessions.send': 'Send prompt',
    'sessions.steer': 'Steer run',
    'sessions.interrupt': 'Interrupt run',
    'sessions.answer': 'Answer request',
    'sessions.start': 'Start session',
    'remote.input': 'Terminal input'
  },
  never: 'Never',
  activityWriteFailed: 'Activity is not being recorded. You can still send prompts.',
  activityUnavailable: 'Activity unavailable'
}
