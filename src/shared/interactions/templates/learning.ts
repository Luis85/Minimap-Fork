/**
 * Die Vorlagen für Lernen und Prüfen (E2, E3): das Quiz „Agentenwissen“ und der interaktive Bericht. Beide sind
 * informativ und erhöhen keinen Zähler offener Entscheidungen. Hier stehen nur geprüfte Beispieldaten; Lernmodus
 * und Selbsttest baut 28, Befunde und Belege 30. Bis dahin setzt der Controller die Zwecke `quiz` und `report`
 * nicht um, eine Anlage aus diesen Vorlagen ist `unsupported` (die Suche nennt das als `available: false`).
 *
 * Die Daten folgen den Beispielen des Clickdummys (`prototype/auswahlseiten/quiz.js`, `report.js`): vier
 * Aufgaben zum Agentenwissen (Einzelwahl, Mehrfachwahl, Zahl, Kurztext) und drei Befunde einer Revision, einer
 * davon ohne Beleg. Das Quiz trägt sein Modell aus 27 (`quiz`, geprüft mit `checkQuiz` aus 12); der Compose-Baum
 * zeigt dieselben Aufgaben mit denselben IDs. Wie die Aufgaben endgültig dargestellt werden, legt 28 fest (Q92).
 */
import type { InteractionTemplate } from './template'

const quiz: InteractionTemplate = {
  id: 'quiz',
  version: 1,
  origin: 'app',
  goal: 'quiz',
  title: 'Knowledge quiz',
  useCase: 'Practice or self-test with known answers; scored locally, shared only if the user releases it.',
  keywords: ['quiz', 'learn', 'practice', 'test', 'exercise', 'onboarding', 'lern', 'ubung', 'uben', 'selbsttest'],
  mode: 'informational',
  content: {
    type: 'compose',
    title: 'Agent knowledge',
    children: [
      {
        kind: 'choice',
        id: 'delivery',
        label: 'A wait call ends without an answer. What happened?',
        options: [
          { id: 'declined', label: 'The question was declined.' },
          { id: 'pending', label: 'The agent has no result yet.' },
          { id: 'confirmed', label: 'The recommendation is confirmed.' }
        ]
      },
      {
        kind: 'many',
        id: 'privacy',
        label: 'What stays in the local draft without live sharing?',
        options: [
          { id: 'pick', label: 'Picking a variant' },
          { id: 'send', label: 'Sending answers' },
          { id: 'comment', label: 'Typing a comment' }
        ]
      },
      {
        kind: 'slider',
        id: 'status',
        label: 'Three questions are open, one gets answered, two reports need no answer. What does the counter show?',
        min: 0,
        max: 5
      },
      { kind: 'text', id: 'protocol', label: 'Which protocol connects the agent with the interaction server?' }
    ]
  },
  fields: ['title', 'children'],
  quiz: {
    quizId: 'agent-knowledge',
    version: 1,
    passPercent: 75,
    tasks: [
      {
        id: 'delivery',
        kind: 'single',
        points: 1,
        options: [{ id: 'declined' }, { id: 'pending' }, { id: 'confirmed' }],
        correct: 'pending',
        hint: 'Question and transport have different deadlines.',
        explanation: 'An expired wait call leaves the decision open.'
      },
      {
        id: 'privacy',
        kind: 'multiple',
        points: 1,
        options: [{ id: 'pick' }, { id: 'send' }, { id: 'comment' }],
        correct: ['pick', 'comment'],
        explanation: 'Choice and comment belong to the draft; only sending transmits confirmed data.'
      },
      {
        id: 'status',
        kind: 'number',
        points: 1,
        value: '2',
        tolerance: '0',
        units: ['questions'],
        unitRequired: false,
        decimalSeparator: 'either',
        explanation: 'Two questions stay open; reports do not raise the counter.'
      },
      {
        id: 'protocol',
        kind: 'short_text',
        points: 1,
        accepted: ['MCP', 'Model Context Protocol'],
        normalize: { locale: 'en', case: 'ignore', whitespace: 'collapse', diacritics: 'ignore' },
        explanation: 'The Model Context Protocol carries requests and results.'
      }
    ]
  },
  returns: {
    kind: 'quiz_result',
    fields: 'quizId, quizVersion, attemptId, scope, score and possible; only after the user shares the attempt',
    example: {
      quizId: 'agent-knowledge',
      quizVersion: 1,
      attemptId: 'try-1',
      scope: 'aggregate',
      score: 3,
      possible: 4
    }
  }
}

const report: InteractionTemplate = {
  id: 'report',
  version: 1,
  origin: 'app',
  goal: 'report',
  title: 'Interactive report',
  useCase: 'Findings of one revision with evidence or a named gap; the user reads, filters and may pick follow-ups.',
  keywords: ['report', 'findings', 'evidence', 'audit', 'check', 'bericht', 'befund', 'beleg', 'pruf', 'analyse'],
  mode: 'informational',
  content: {
    type: 'compose',
    title: 'Check MCP in the code',
    children: [
      {
        kind: 'data',
        id: 'findings',
        title: 'Findings of revision 97a83bd4b',
        columns: [
          { key: 'finding', label: 'Finding', kind: 'text' },
          { key: 'state', label: 'State', kind: 'text' },
          { key: 'task', label: 'Next step', kind: 'text' }
        ],
        rows: [
          {
            rowId: 'server',
            cells: ['The server is missing at start', 'Evidenced', 'Pass the server only to enabled test runs'],
            evidence: { sourceId: 'request', revision: '97a83bd4b', line: 54 }
          },
          {
            rowId: 'init',
            cells: ['Initialization checks the server list', 'Evidenced', 'Reject a foreign server in a test'],
            evidence: { sourceId: 'activities', revision: '97a83bd4b', line: 21 }
          },
          {
            rowId: 'return',
            cells: ['Return path to the agent', 'Not checked', 'Prove delivery with two isolated test sessions']
          }
        ],
        sources: [
          {
            sourceId: 'request',
            label: 'request.ts',
            revision: '97a83bd4b',
            path: 'src/main/adapters/claude-native/request.ts'
          },
          {
            sourceId: 'activities',
            label: 'activities.ts',
            revision: '97a83bd4b',
            path: 'src/main/adapters/claude-native/activities.ts'
          }
        ]
      },
      {
        kind: 'choice',
        id: 'next',
        label: 'Follow-up',
        optional: true,
        options: [
          { id: 'ticket', label: 'Draft a ticket' },
          { id: 'recheck', label: 'Check again' }
        ]
      }
    ]
  },
  fields: ['title', 'children'],
  returns: {
    kind: 'request',
    fields: 'action and the selected finding ids of the revision; only after an explicit user action',
    example: { action: 'follow_up', data: { revision: '97a83bd4b', findingIds: ['server', 'return'] } }
  }
}

export const LEARNING_TEMPLATES: readonly InteractionTemplate[] = [quiz, report]
