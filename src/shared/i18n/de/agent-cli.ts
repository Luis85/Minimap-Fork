/**
 * Die Wörter des Programms `minimap` (agenten-zugriff/16): Hilfe, dazu Gründe, die nur sie gibt oder zu denen sie den
 * nächsten Schritt nennt; ein Wort hier geht dem kurzen aus `agentReasons` vor. Die
 * Beschreibungen der Befehle kommen aus dem Katalog der Agenten-API (englisch, für das Modell), nicht von hier.
 */
export const agentCli = {
  usage: 'Aufruf',
  commands: 'Befehle',
  options: 'Optionen',
  none: 'keine',
  input: 'Eingabe',
  example: 'Beispiel',
  level: 'Stufe',
  /** Hinter der Stufe „Steuern“ in der Hilfe. */
  controlOnRequest: 'nur auf Anfrage erteilt, im Terminal von „minimap serve“ oder im Fenster unter „Zugriff erteilen“',
  /** `access-pending`, wenn dem Aufrufer mit Client-Token höchstens „Sehen“ fehlt: Das erteilt auch das Terminal. */
  pendingBelowControl:
    'Zugriff angefragt: im Terminal von „minimap serve“ antworten, „minimap token grant --name <Name>“ rufen oder Projekt in Minimap öffnen und dort unter „Zugriff erteilen“ antworten',
  /** `outside-scope`, wenn das Token nicht zum Ordner aus `--folder` gehört. */
  foreignFolder:
    'Ordner gehört nicht zum Projekt des Tokens, auch ein Unterordner kann ein eigenes Projekt sein: --folder weglassen (dann gilt das Projekt des Tokens) oder das Token des anderen Projekts als MINIMAP_CLIENT_TOKEN setzen',
  /** Dasselbe in einer Session von Minimap: Dort gilt immer deren Token. */
  foreignFolderInSession:
    'Ordner gehört nicht zum Projekt dieser Session, auch ein Unterordner kann ein eigenes Projekt sein: --folder weglassen (dann gilt das Projekt der Session)',
  /** `invalid-input`, wenn sich keine Angabe nennen lässt: ein fremder Name könnte ein Geheimnis sein. */
  unnamed: 'Eingabe ungültig, eine Angabe ist unbekannt oder passt nicht, siehe --help',
  quoting:
    'So in einer POSIX-Shell. In cmd.exe außen " statt \' und innen \\" statt ", in Windows PowerShell 5.1 nur innen \\" statt ".',
  nullValue: 'Ein Flag nimmt hier nur Text, auch das Wort null. Den Wert null gibt nur die Eingabe als JSON.',
  fixed: {
    body: 'Ganze Eingabe als ein JSON-Objekt statt der Flags',
    json: 'Antwort als eine Zeile JSON mit Grund und Fassung; ohne kommt der Wert, bei manchen Befehlen auch als JSON',
    stream: 'Jedes Element als eine Zeile JSON, Ende mit Strg+C',
    folder: 'Nur in diesem Ordner; gehört das Token zu einem anderen, lehnt der Aufruf ab (ohne: Ordner des Tokens)',
    out: 'Bild in diese Datei, - für stdout',
    help: 'Hilfe'
  },
  /** Der Weg für eigene Skripte, in der Hilfe von `serve` und `token`. */
  steps: [
    'Eigene Skripte rufen Minimap so:',
    '  1. Token anlegen, es erscheint nur einmal:  minimap token create --folder <Ordner> --name <Name>',
    '  2. Umgebungsvariable setzen:                MINIMAP_CLIENT_TOKEN=<Token>',
    '  3. Aufrufen:                                minimap board show'
  ].join('\n'),
  /** `minimap serve` (agenten-zugriff/32). */
  serve: {
    help: 'Minimap ohne Fenster starten, Ende mit Strg+C',
    ready: 'Kern bereit',
    running: 'Kern läuft schon; gehört er zur App, endet er mit ihr',
    busy: (reason: string) => `Kern läuft weiter: ${reason}. Noch einmal Strg+C beendet ihn trotzdem`,
    folder: 'Umgebung in diesem Ordner öffnen, mehrfach möglich',
    foldersClosed: 'Ordner nicht geöffnet: „--folder“ gilt nur beim Start des Kerns',
    /** Die Rückfrage zur Stufe im Terminal (agenten-zugriff/46). */
    question: {
      title: 'Zugriff erteilen?',
      client: 'Client',
      agent: 'Agent',
      id: 'Kennung',
      folder: 'Ordner',
      level: 'Stufe',
      answers: { '15m': '15m', '1h': '1h', app: 'kern', decline: 'nein' },
      untilEnd: 'bis der Kern endet',
      prompt: (terms: readonly string[], decline: string) =>
        `Erteilen mit: ${terms.join(', ')}. Ablehnen mit: ${decline}`,
      unclear: 'Nichts erteilt',
      early: 'Zeile begann vor der Frage und zählt nicht, bitte noch einmal',
      closed: 'Anfrage nicht mehr offen',
      ended: 'Eingabe beendet, Anfragen bleiben offen',
      granted: 'Zugriff erteilt',
      declined: 'Zugriff abgelehnt',
      gone: 'Anfrage nicht mehr offen, nichts geändert',
      /** Nichts erteilt, die Anfrage ist noch offen und die Frage kommt noch einmal (agenten-zugriff/45). */
      'not-recorded': 'Nichts erteilt, Journal der Erteilungen nicht beschreibbar',
      'access-higher': 'Schon mehr erlaubt, nichts geändert',
      'access-off': 'Zugriff steht in den Einstellungen auf „Aus“, nichts geändert'
    }
  },
  /** `minimap stop` (agenten-zugriff/33). */
  stop: {
    help: 'Kern aus „minimap serve“ beenden, wenn ihn nichts hält',
    done: 'Kern beendet'
  },
  /** `minimap token` (agenten-zugriff/35). */
  token: {
    help: 'Client-Tokens für fremde Programme anlegen, auflisten, widerrufen und ihren Zugriff neu erteilen',
    note: [
      'Nur an einem Terminal. Der Zugriff ist immer „see“ und gilt, bis der Kern endet; danach erteilt ihn „grant“ neu.',
      '„control“, etwa für neue Tickets, gibt es nur auf Anfrage: Der erste Aufruf fragt an, dann im Terminal von „minimap serve“ antworten oder das Projekt in Minimap öffnen und dort unter „Zugriff erteilen“ antworten.',
      'Nach einem Neustart hält diese Anfrage auch „see“ auf, bis sie beantwortet ist.',
      '--folder ist der Ordner des Projekts selbst; ein Unterordner gilt als eigenes Projekt.',
      'Ein Name darf mehrfach vorkommen; dann sagt --client=<Kennung> statt --name, welches Token gemeint ist. Die Kennung nennt „list“.'
    ].join('\n'),
    created: 'Client-Token angelegt',
    revoked: 'Client-Token widerrufen',
    granted: 'Zugriff erteilt, bis der Kern endet',
    lost: (client: string) => `Token nicht ausgegeben, widerrufen mit: minimap token revoke --client=${client}`,
    again: (client: string) => `Noch einmal versuchen: minimap token revoke --client=${client}`,
    levels: { off: 'Aus', view: 'Ansicht', see: 'Sehen', control: 'Steuern' }
  },
  /** Das Fenster in der Textfassung von `core.status` (agenten-zugriff/34). */
  coreWindow: { open: 'Fenster offen', none: 'kein Fenster' },
  /** Woran es bei `not-checked` liegt, neben dem Grund (agenten-zugriff/68). */
  causes: {
    'claude-not-started': 'Claude Code startet nicht',
    'claude-no-answer': 'Claude Code antwortet nicht',
    'claude-unreadable': 'Antwort von Claude Code nicht lesbar',
    'sessions-unknown': 'Sessions nicht feststellbar'
  },
  reasons: {
    'access-pending':
      'Zugriff angefragt: im Terminal von „minimap serve“ antworten oder Projekt in Minimap öffnen und dort unter „Zugriff erteilen“ antworten',
    'access-expired':
      'Zugriff abgelaufen: im Terminal von „minimap serve“ antworten oder Projekt in Minimap öffnen und dort unter „Zugriff erteilen“ antworten; steht dort nichts, noch einmal aufrufen',
    'no-caller':
      'Aufrufer unbekannt: Token anlegen mit „minimap token create --folder <Ordner> --name <Name>“, als MINIMAP_CLIENT_TOKEN setzen, noch einmal aufrufen',
    /** Das Bild ließ sich nicht in die Datei aus `--out` schreiben. */
    'out-failed': 'Bild nicht geschrieben',
    'app-not-running': 'Minimap läuft nicht, Start mit „minimap serve“',
    'app-not-found': 'Programm der App nicht gefunden',
    'start-failed': 'Kern nicht gestartet',
    'start-timeout': 'Kern nicht rechtzeitig bereit',
    'core-ended': 'Kern unerwartet beendet',
    'listen-failed': 'lokale Tür nicht geöffnet',
    'access-list-failed': 'lokale Tür nicht geschützt',
    'file-failed': 'Datei der lokalen Tür nicht geschrieben',
    'session-running': 'eine Session läuft',
    'program-running': 'in einem Terminal läuft ein Programm',
    'work-running': 'eine Erweiterung arbeitet noch',
    'unsaved-changes': 'ungespeicherte Änderungen',
    'not-checked': 'nicht feststellbar, ob noch etwas läuft',
    'window-open': 'ein Fenster ist offen',
    'start-pending': 'Kern startet noch',
    'not-served': 'Kern nicht mit „minimap serve“ gestartet, Ende in der App',
    'stop-timeout': 'Kern noch nicht beendet',
    'no-terminal': 'nur an einem Terminal möglich',
    'session-token': 'in einer Session von Minimap nicht möglich',
    'level-too-high':
      '„control“ nur auf Anfrage: Ein Aufruf, der es braucht, fragt an, dann im Terminal von „minimap serve“ antworten oder das Projekt in Minimap öffnen und dort unter „Zugriff erteilen“ antworten',
    'access-higher': 'schon mehr erlaubt, nichts geändert',
    'access-off': 'Zugriff steht in den Einstellungen auf „Aus“, nichts geändert',
    'request-higher':
      'eine offene Anfrage verlangt mehr, nichts geändert: im Terminal von „minimap serve“ antworten oder Projekt in Minimap öffnen und dort unter „Zugriff erteilen“ antworten',
    'folder-not-found': 'Ordner nicht gefunden',
    'ambiguous-name': 'mehrere Client-Tokens heißen so, statt --name eine Kennung nehmen: --client=<Kennung>',
    'not-loaded': 'Client-Tokens nicht gelesen',
    'write-failed': 'nicht gespeichert',
    'revoke-not-saved': 'widerrufen, aber nicht gespeichert: nach einem Neustart gilt das Client-Token wieder'
  }
}
