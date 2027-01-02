/** Wie der letzte Auftrag eines Chats am Handy endete, wenn nicht mit einer Antwort. */
export const remoteEnding = {
  failed: 'Task failed',
  interrupted: 'Task interrupted',
  unknown: 'Outcome unknown',
  maybeDone: 'The task may still have been carried out.',
  goesOn: 'Your next message continues the chat.',
  unanswered: 'Request declined: sharing on the server had ended.',
  reason: {
    'rate-limited': 'Limit reached',
    'signed-out': 'Signed out',
    'step-limit': 'Step limit reached',
    'context-full': 'Context full',
    'output-limit': 'Output too large',
    timeout: 'Agent did not respond for too long',
    'server-crashed': 'Ollama crashed'
  }
}
