/**
 * Die Fehlerfälle des Kurztyps `failure` für get_docs (agent-driven-interactions/56, Q92: 54–58 tragen ihre
 * Fehlerfälle direkt ein), Pfad `errors/failure`. Jeder Fall ist ausführbar: Der Inhalt bzw. die Antwort ergibt
 * genau diesen Pfad und diese Regel; ein Test prüft das gegen den Server. Abgewiesen wird ohne Echo der Eingabe.
 */

/** Ein abgewiesener Inhalt von create_interaction. */
interface ContentCase {
  name: string
  content: Record<string, unknown>
  path: string
  rule: string
}

/** Eine abgewiesene Antwort (etwa aus einem Werkzeug, das Antworten prüft). */
interface AnswerCase {
  name: string
  payload: Record<string, unknown>
  path: string
  rule: string
}

const base = { type: 'failure', service: 'Import service', attemptMs: 800, recoveryMs: 2_100 }

export const FAILURE_ERRORS: {
  text: string
  cases: readonly ContentCase[]
  answers: readonly AnswerCase[]
} = {
  text: 'create_interaction refuses failure content with invalid_input, a JSON pointer and a rule; fix that field and call again with the same requestKey. attemptMs is a whole number from 1 to 60000, recoveryMs from 0 to 600000, both synthetic: Minimap only computes the timeline, it never waits, connects to or disturbs the service. retries (1 to 10) and pauseMs (0 to 10000 in steps of 10) are chosen by the user and appear only with strategy retry.',
  cases: [
    {
      name: 'service without visible text',
      content: { ...base, service: ' ' },
      path: '/content/service',
      rule: 'not_empty'
    },
    {
      name: 'attempt without duration',
      content: { ...base, attemptMs: 0 },
      path: '/content/attemptMs',
      rule: 'out_of_range'
    },
    {
      name: 'attempt over one minute',
      content: { ...base, attemptMs: 60_001 },
      path: '/content/attemptMs',
      rule: 'out_of_range'
    },
    {
      name: 'negative recovery',
      content: { ...base, recoveryMs: -1 },
      path: '/content/recoveryMs',
      rule: 'out_of_range'
    },
    {
      name: 'fractional recovery',
      content: { ...base, recoveryMs: 2_100.5 },
      path: '/content/recoveryMs',
      rule: 'whole_number'
    },
    {
      name: 'recovery as text',
      content: { ...base, recoveryMs: '2100' },
      path: '/content/recoveryMs',
      rule: 'wrong_type'
    },
    {
      name: 'missing attempt duration',
      content: { type: 'failure', service: 'Import service', recoveryMs: 2_100 },
      path: '/content/attemptMs',
      rule: 'required'
    },
    {
      name: 'retries set by the agent',
      content: { ...base, retries: 2 },
      path: '/content/retries',
      rule: 'unknown_field'
    }
  ],
  answers: [
    { name: 'retry without pause', payload: { strategy: 'retry', retries: 2 }, path: '/pauseMs', rule: 'required' },
    {
      name: 'pause off the 10 ms grid',
      payload: { strategy: 'retry', retries: 2, pauseMs: 255 },
      path: '/pauseMs',
      rule: 'invalid_value'
    },
    { name: 'abort with retries', payload: { strategy: 'abort', retries: 2 }, path: '/retries', rule: 'unknown_field' },
    { name: 'unknown strategy', payload: { strategy: 'restart' }, path: '/strategy', rule: 'allowed_value' }
  ]
}
