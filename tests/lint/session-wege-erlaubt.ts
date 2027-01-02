/**
 * Die Wege am Session-Dienst vorbei, die es heute noch gibt (sessions/103, E381). Die Listen werden nur kürzer: Ein neuer
 * Weg gehört in den Dienst (ADR 0066), nicht hierher. Das genannte Ticket baut seine Zeilen ab und löscht sie hier.
 * `session-wege.ts` sagt, was als Weg zählt; `session-wege.test.ts` vergleicht genau, in beide Richtungen.
 */
import type { Kind } from './session-wege'

interface Row {
  /** Pfad unter `src/main`. */
  readonly file: string
  readonly calls: readonly string[]
}
/** Ein Weg, den ein Ticket abbaut. */
export interface Temporary extends Row {
  readonly ticket: `${string}/${number}`
}
/** Ein Aufruf, der kein eigener Weg ist und bleiben darf, mit Grund. */
export interface Kept extends Row {
  readonly reason: string
}

const REGISTER: readonly Temporary[] = [
  { file: 'sessions/sessions.ts', calls: ['SessionRegister.moved', 'SessionRegister.project'], ticket: 'sessions/105' },
  { file: 'sessions/native-overview.ts', calls: ['SessionRegister.project'], ticket: 'sessions/105' },
  {
    file: 'sessions/session-events.ts',
    calls: [
      'SessionRegister.activity',
      'SessionRegister.change',
      'SessionRegister.finish',
      'SessionRegister.project',
      'SessionRegister.start'
    ],
    ticket: 'sessions/105'
  },
  {
    file: 'sessions/single-run.ts',
    calls: ['SessionRegister.change', 'SessionRegister.finish', 'SessionRegister.start'],
    ticket: 'sessions/105'
  },
  { file: 'sessions/chat-remains.ts', calls: ['SessionRegister.forget'], ticket: 'sessions/126' },
  {
    file: 'providers/ownership.ts',
    calls: ['SessionRegister.finish', 'SessionRegister.markWriter'],
    ticket: 'sessions/105'
  },
  {
    file: 'app/catalog-session-commands.ts',
    calls: ['SessionRegister.background', 'SessionRegister.change', 'SessionRegister.finish'],
    ticket: 'sessions/105'
  },
  // Als `trackSession` und `sessionStarted` an `terminal/terminal-observer.ts` und `terminal/terminals.ts`.
  {
    file: 'app/phases/providers.ts',
    calls: ['SessionRegister.background', 'SessionRegister.terminal'],
    ticket: 'sessions/105'
  },
  // Der zweite Schreiber der Datei: die alten Ablagen unter `links`, am Register vorbei.
  { file: 'adapters/app-data/session-links.ts', calls: ['APP_FILES.sessionRegister'], ticket: 'sessions/99' }
]

const START: readonly Temporary[] = [
  // Native Sessions anlegen und der erste Auftrag.
  {
    file: 'ipc/routes/native.ts',
    calls: [
      'NativeSessions.fork',
      'NativeSessions.open',
      'createHandoffs.send',
      'createNativeMail.command',
      'createNativeTeam.launch',
      'startNative'
    ],
    ticket: 'sessions/106'
  },
  { file: 'ipc/routes/native.ts', calls: ['createNativeAutomations.command'], ticket: 'sessions/109' },
  { file: 'device-sessions/session-start.ts', calls: ['NativeSessions.open', 'startNative'], ticket: 'sessions/106' },
  { file: 'device-sessions/native-chat.ts', calls: ['startNative'], ticket: 'sessions/106' },
  { file: 'device-sessions/waiting-start.ts', calls: ['startNative'], ticket: 'sessions/106' },
  {
    file: 'app/catalog-session-commands.ts',
    calls: ['NativeConversation.start', 'NativeSessions.open'],
    ticket: 'sessions/106'
  },
  {
    file: 'app/workflow-native-delivery.ts',
    calls: ['NativeConversation.start', 'NativeSessions.open'],
    ticket: 'sessions/106'
  },
  { file: 'sessions/native-handoff.ts', calls: ['NativeSessions.openLinked'], ticket: 'sessions/106' },
  {
    file: 'sessions/native-team.ts',
    calls: ['NativeConversation.start', 'NativeSessions.openLinked'],
    ticket: 'sessions/106'
  },
  {
    file: 'sessions/mail-delivery.ts',
    calls: ['NativeConversation.start', 'NativeSessions.openLinked'],
    ticket: 'sessions/106'
  },
  {
    file: 'sessions/automation-run.ts',
    calls: ['NativeConversation.start', 'NativeSessions.openLinked'],
    ticket: 'sessions/106'
  },
  { file: 'sessions/native-sessions.ts', calls: ['startNative'], ticket: 'sessions/106' },
  { file: 'sessions/start-native.ts', calls: ['NativeConversation.start'], ticket: 'sessions/106' },
  { file: 'sessions/native-verification.ts', calls: ['NativeConversation.start'], ticket: 'sessions/87' },

  // Terminal-Sessions: Hintergrunddienst und direkte PTY.
  { file: 'ipc/routes/shell.ts', calls: ['startDirect'], ticket: 'sessions/79' },
  { file: 'ipc/routes/handoff-terminal.ts', calls: ['startDirect', 'startNewSession'], ticket: 'sessions/107' },
  { file: 'ipc/routes/new-session.ts', calls: ['startNewSession'], ticket: 'sessions/107' },
  { file: 'app/catalog-session-commands.ts', calls: ['startNewSession'], ticket: 'sessions/107' },
  { file: 'app/workflow-interactive.ts', calls: ['startNewSession'], ticket: 'sessions/107' },
  { file: 'autopilot/start-ticket.ts', calls: ['startNewSession'], ticket: 'sessions/107' },
  { file: 'sessions/new-session.ts', calls: ['launchDirect'], ticket: 'sessions/107' },
  { file: 'sessions/launch-background.ts', calls: ['AgentSessions.startInBackground'], ticket: 'sessions/107' },

  // Fortsetzen.
  {
    file: 'ipc/routes/native.ts',
    calls: ['NativeConversation.acceptLogin', 'NativeConversation.resume'],
    ticket: 'sessions/108'
  },
  { file: 'ipc/routes/sessions.ts', calls: ['resumeSession'], ticket: 'sessions/108' },
  { file: 'device-sessions/native-chat.ts', calls: ['NativeConversation.resume'], ticket: 'sessions/108' },
  { file: 'device-sessions/waiting-start.ts', calls: ['NativeConversation.resume'], ticket: 'sessions/108' },
  { file: 'app/workflow-native-delivery.ts', calls: ['NativeConversation.resume'], ticket: 'sessions/108' },
  { file: 'app/workflow-interactive.ts', calls: ['resumeSession'], ticket: 'sessions/108' },
  {
    file: 'app/workflow-session-halt.ts',
    calls: ['AgentSessions.resumeInBackground', 'resumeWithPrompt'],
    ticket: 'sessions/108'
  },
  { file: 'sessions/resume.ts', calls: ['AgentSessions.resumeInBackground'], ticket: 'sessions/108' },

  // Minimaps eigene Starter ohne Aufrufer.
  { file: 'autopilot/ticket-turn.ts', calls: ['harnessTurn'], ticket: 'sessions/109' },
  { file: 'ipc/plugins/inbox/autopilot.ts', calls: ['BackgroundTurnControl.resume'], ticket: 'sessions/109' },
  { file: 'ipc/plugins/inbox/resume.ts', calls: ['BackgroundTurnControl.resume'], ticket: 'sessions/109' },
  // Der Lauf hinter `agent-inbox/delivery-turn.ts`: Zustellungen bleiben Läufe, bis das Ticket sie umstellt.
  { file: 'agent-inbox/turn-outcome.ts', calls: ['harnessTurn'], ticket: 'agent-inbox/72' }
]

const STOP: readonly Temporary[] = [
  { file: 'app/autopilot-parts.ts', calls: ['stopRunning'], ticket: 'sessions/108' },
  { file: 'app/phases/work.ts', calls: ['stopRunning'], ticket: 'sessions/108' },
  { file: 'app/sandbox-deletion-parts.ts', calls: ['stopRunning'], ticket: 'sessions/108' },
  { file: 'app/workflow-session-halt.ts', calls: ['stopRunning'], ticket: 'sessions/108' },
  { file: 'quit/quit.ts', calls: ['stopRunning'], ticket: 'sessions/108' },
  { file: 'quit/stop-from-window.ts', calls: ['stopRunning'], ticket: 'sessions/108' },
  { file: 'ipc/routes/native.ts', calls: ['NativeConversation.close'], ticket: 'sessions/108' },
  { file: 'sessions/end-native.ts', calls: ['NativeConversation.close'], ticket: 'sessions/108' },
  { file: 'sessions/native-folder-work.ts', calls: ['NativeConversation.close'], ticket: 'sessions/108' },
  { file: 'sessions/native-conversation.ts', calls: ['SessionOwnership.confirmLost'], ticket: 'sessions/108' },

  // Aufräumen nach einem Start, den der Anbieter nicht annahm.
  {
    file: 'app/catalog-session-commands.ts',
    calls: ['NativeConversation.close', 'NativeSessions.deleteHistory'],
    ticket: 'sessions/106'
  },
  {
    file: 'app/workflow-native-delivery.ts',
    calls: ['NativeConversation.close', 'NativeSessions.deleteHistory'],
    ticket: 'sessions/106'
  },
  {
    file: 'device-sessions/session-start.ts',
    calls: ['NativeConversation.close', 'NativeSessions.deleteHistory'],
    ticket: 'sessions/106'
  },
  { file: 'sessions/native-sessions.ts', calls: ['NativeConversation.close'], ticket: 'sessions/106' },

  // Archivieren und löschen.
  { file: 'ipc/routes/native.ts', calls: ['NativeSessions.deleteHistory'], ticket: 'sessions/126' },
  { file: 'ipc/routes/sessions.ts', calls: ['archiveSession'], ticket: 'sessions/126' },
  { file: 'sessions/native-branches.ts', calls: ['NativeConversation.close'], ticket: 'sessions/126' }
]

export const TEMPORARY: Readonly<Record<Kind, readonly Temporary[]>> = { register: REGISTER, start: START, stop: STOP }

export const KEPT: Readonly<Record<Kind, readonly Kept[]>> = {
  register: [
    {
      file: 'adapters/app-data/profile.ts',
      calls: ['APP_FILES.sessionRegister'],
      reason: 'Reicht dem Register seine Datei; geschrieben wird erst dort.'
    }
  ],
  start: [
    {
      file: 'agent-api/sessions/turns.ts',
      calls: ['NativeSessions.sendTurn'],
      reason: 'Der Handler von `sessions.send` steht hinter dem Tor.'
    },
    {
      file: 'app/account-sessions.ts',
      calls: ['AgentSessions.resumeInBackground', 'AgentSessions.startInBackground', 'BackgroundTurnControl.resume'],
      reason: 'Hüllt den Port des Anbieters ein und wählt das Konto; ruft nie von sich aus.'
    },
    {
      file: 'app/session-parts.ts',
      calls: ['AgentSessions.resumeInBackground', 'AgentSessions.startInBackground'],
      reason: 'Reicht den Port des Anbieters an die Starts weiter.'
    },
    {
      file: 'providers/account-turns.ts',
      calls: ['harnessTurn'],
      reason: 'Wählt das Konto für einen Lauf, den ein anderer beginnt.'
    },
    {
      file: 'providers/policy.ts',
      calls: ['harnessTurn'],
      reason: 'Die Freigabe selbst: letzte Station vor dem Anbieter, sie trägt den Lauf ein.'
    },
    {
      file: 'providers/read-only-reply.ts',
      calls: ['harnessTurn'],
      reason: 'Einzelner Lauf für Assistenten oder Routinen mit den Rechten des geprüften Profils.'
    },
    {
      file: 'agents/thought.ts',
      calls: ['harnessTurn'],
      reason: 'Ein Gedanke eines Agenten ist ein Lauf mit Nur-Lesen; die Freigabe trägt ihn ein.'
    }
  ],
  stop: []
}
