/**
 * Die Stellen, die eine Architekturregel heute verletzen oder als Einzige etwas dürfen (architecture/167), jede mit
 * Grund. Eine neue Stelle braucht zuerst den Weg, den die Regel nennt, und nur sonst eine Zeile hier; eine Zeile ohne
 * Stelle scheitert. `bestand.ts` sagt, was zählt. Die Dateien mit Importen aus dem Vertrag stehen in
 * `bestand-domaene-mit-vertrag.ts`.
 */
interface Place {
  readonly file: string
  readonly reason: string
}

/** Routen reichen nur weiter (ADR 0015): Freigaben mit eigener Uhr, bis vertrag-und-ipc/04 sie herausholt. */
export const ROUTES_WITH_CLOCK: readonly Place[] = [
  {
    file: 'src/main/ipc/routes/extension-flow.ts',
    reason: 'Die Freigabe einer Erweiterung läuft nach zwei Minuten ab.'
  },
  { file: 'src/main/ipc/routes/terminal-focus.ts', reason: 'Die Freigabe für den Fokus läuft nach drei Sekunden ab.' }
]

interface Listener extends Place {
  /** Die Angaben an `listen`, wie sie im Code stehen. */
  readonly given: string
}

/** Wer auf einem Server lauscht. Ab Werk nur auf diesem Rechner; das LAN nur Remote Control nach Kopplung. */
export const SERVERS: readonly Listener[] = [
  {
    file: 'src/main/adapters/remote-control/index.ts',
    given: 'port, address, …',
    reason: 'HTTPS für gekoppelte Handys an einer privaten Adresse im LAN, nur solange Remote Control an ist.'
  },
  {
    file: 'src/main/adapters/mcp-http/loopback.ts',
    given: '{ host: address, port }, …',
    reason: 'Der MCP-Endpunkt an `127.0.0.1` und `::1`, ab Werk aus.'
  },
  {
    file: 'src/main/adapters/codex/callback.ts',
    given: "0, '127.0.0.1', …",
    reason: 'Nimmt den Rückruf der Anmeldung im Browser an, freier Port auf diesem Rechner.'
  },
  {
    file: 'src/main/adapters/electron/guest-proxy.ts',
    given: "0, '127.0.0.1', …",
    reason: 'Weist jede Verbindung der Gastseiten ab, freier Port auf diesem Rechner.'
  },
  {
    file: 'src/main/adapters/pipe-lines.ts',
    given: 'address, …',
    reason: 'Pipe oder Socket-Datei des eigenen Nutzers, etwa für die Tür des Kerns.'
  },
  {
    file: 'src/main/adapters/app-data/inbox-pipe.ts',
    given: 'path',
    reason: 'Pipe oder Socket-Datei des eigenen Nutzers für den Inbox-Dienst.'
  }
]

/** `listen` an etwas anderem als einem Server. */
export const NO_SERVERS: readonly Listener[] = [
  {
    file: 'src/main/mcp-endpoint/endpoint.ts',
    given: 'port, {  }',
    reason: 'Ruft den Port `McpHttpHost`; gelauscht wird in `mcp-http/loopback.ts`.'
  },
  {
    file: 'src/main/ipc/plugins/extension-development/tools-gateway.ts',
    given: '…',
    reason: 'Ruft den Port `LocalToolHost`; gelauscht wird in `pipe-lines.ts`.'
  },
  {
    file: 'src/main/studio/tool.ts',
    given: '…',
    reason: 'Ruft den Port `LocalToolHost`; gelauscht wird in `pipe-lines.ts`.'
  },
  {
    file: 'src/main/work-contexts/mcp-access.ts',
    given: 'connect',
    reason: 'Ruft den Port für Arbeitsstände; gelauscht wird in `pipe-lines.ts`.'
  },
  {
    file: 'src/main/adapters/codex/rpc.ts',
    given: 'receive, close',
    reason: 'Liest die Ausgabe des Prozesses von Codex.'
  },
  {
    file: 'src/main/interaction-mcp/book-controller.ts',
    given: 'weitergereicht',
    reason: 'Meldet, wer auf eine Antwort wartet.'
  },
  {
    file: 'src/main/ipc/plugins/design-studio/studio-design-systems.ts',
    given: '…',
    reason: 'Hört auf geänderte Zuordnungen im Studio.'
  }
]

interface Names extends Place {
  /** Der Name im Profil, Teile mit `/` verbunden; ein Name aus einer Konstante steht als ihr Name. */
  readonly names: readonly string[]
}

const HANDS_OVER = 'Der Zusammenbau gibt dem Adapter seinen Ort im Profil.'

/** Wer außerhalb der Adapter und von `src/main/ports/app-data.ts` einen Namen im Profil nennt. */
export const PROFILE_NAMES: readonly Names[] = [
  {
    file: 'src/main/app/agent-api-host-parts.ts',
    names: [
      '...AGENT_DOOR_FILE',
      'agent-api',
      'agent-api/clients.json',
      'agent-api/devices.json',
      'agent-api/remote-certificate.json',
      'agent-api/server',
      'interactions-tool',
      'remote-control'
    ],
    reason: HANDS_OVER
  },
  {
    file: 'src/main/app/agent-door-parts.ts',
    names: ['...AGENT_DOOR_FILE'],
    reason: 'Die CLI sucht die Tür des Kerns.'
  },
  { file: 'src/main/app/app-entry.ts', names: ['autopilot-locks'], reason: HANDS_OVER },
  { file: 'src/main/app/autopilot-cache.ts', names: ['autopilot-cache'], reason: HANDS_OVER },
  { file: 'src/main/app/autopilot-cli.ts', names: ['autopilot-locks'], reason: HANDS_OVER },
  { file: 'src/main/app/codex-turn-place.ts', names: ['codex-turn', 'codex-turn/start'], reason: HANDS_OVER },
  { file: 'src/main/app/extension-host-parts.ts', names: ['extensions'], reason: HANDS_OVER },
  {
    file: 'src/main/app/host-parts.ts',
    names: [
      'codex',
      'extension-tools',
      'interaction-packages',
      'minimap-agents/journal-key',
      'start.lock',
      'studio-tool',
      'work-context-mcp',
      'work-contexts.sqlite'
    ],
    reason: HANDS_OVER
  },
  { file: 'src/main/app/mcp-endpoint-parts.ts', names: ['mcp-endpoint/token'], reason: HANDS_OVER },
  { file: 'src/main/app/native-host-parts.ts', names: ['checkout-writers', 'codex'], reason: HANDS_OVER },
  { file: 'src/main/app/ollama-host-parts.ts', names: ['ollama', 'ollama-turns'], reason: HANDS_OVER },
  { file: 'src/main/app/phases/providers.ts', names: ['events'], reason: HANDS_OVER },
  { file: 'src/main/app/profile-host-parts.ts', names: ['native-chats', 'workflow-runs'], reason: HANDS_OVER },
  { file: 'src/main/app/remote-host.ts', names: ['remote-control'], reason: HANDS_OVER },
  { file: 'src/main/app/request-routes.ts', names: ['outside-file-sync'], reason: HANDS_OVER },
  { file: 'src/main/app/sandbox-wiring.ts', names: ['sandboxes.lock'], reason: HANDS_OVER },
  { file: 'src/main/app/scheme-parts.ts', names: ['extensions'], reason: HANDS_OVER },
  { file: 'src/main/host/app-files.ts', names: ['...parts'], reason: 'Hier entsteht jeder Pfad im Profil.' },
  {
    file: 'src/main/ipc/routes/all.ts',
    names: ['remote-control'],
    reason: 'Reicht den Ordner von Remote Control an dessen Dienst; gehört in den Zusammenbau.'
  },
  {
    file: 'src/main/ipc/plugins/extension-development/index.ts',
    names: ['extensions'],
    reason: 'Der Ordner, in dem der Nutzer seine Erweiterungen entwickelt.'
  },
  {
    file: 'src/main/ipc/plugins/canvas/library/routes.ts',
    names: ['PERSONAL_FOLDER'],
    reason: 'Die persönliche Bibliothek: Dateien, die der Nutzer selbst öffnen kann.'
  },
  {
    file: 'src/main/setup/context.ts',
    names: ['USER_SETUP_TEMPLATES_FOLDER/name'],
    reason: 'Eigene Vorlagen des Nutzers für die Einrichtung.'
  },
  {
    file: 'src/main/workflow/follow.ts',
    names: ['LOCAL_TEMPLATES_FOLDER'],
    reason: 'Eigene Vorlagen des Nutzers für Workflows.'
  },
  {
    file: 'src/main/mcp-endpoint/project/gemini-settings.ts',
    names: ['settings.json'],
    reason: 'Nicht im Profil: `.gemini/settings.json` im Projekt heißt nur gleich.'
  }
]
