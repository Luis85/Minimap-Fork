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
  quoting:
    'So in einer POSIX-Shell. In cmd.exe außen " statt \' und innen \\" statt ", in Windows PowerShell 5.1 nur innen \\" statt ".',
  nullValue: 'Ein Flag nimmt hier nur Text, auch das Wort null. Den Wert null gibt nur die Eingabe als JSON.',
  fixed: {
    body: 'Ganze Eingabe als ein JSON-Objekt statt der Flags',
    json: 'Antwort als eine Zeile JSON',
    stream: 'Jedes Element als eine Zeile JSON, Ende mit Strg+C',
    folder: 'Ordner des Aufrufs (Vorgabe: Arbeitsordner)',
    out: 'Bild in diese Datei, - für stdout',
    help: 'Hilfe'
  },
  /** `minimap serve` (agenten-zugriff/32). */
  serve: {
    serviceEnding: (reason?: string) => (reason ? 'Dienst wird beendet (' + reason + ')' : 'Dienst wird beendet'),
    logout: (reason: string) => 'Minimap hält das Abmelden auf – ' + reason,
    logoutDetail: 'Beim Beenden wird laufende Arbeit unterbrochen. Ungespeicherte Änderungen gehen verloren.',
    keep: 'Weiterarbeiten',
    quit: 'Minimap beenden',
    waiting: 'Erweiterungen aus den Nutzerdaten warten. Öffne Minimap und vertraue ihnen im Fenster.',
    help: 'Minimap ohne Fenster starten, Ende mit Strg+C',
    ready: 'Kern bereit',
    running: 'Kern läuft schon',
    busy: (reason: string) => `Kern läuft weiter: ${reason}. Noch einmal Strg+C beendet ihn trotzdem`,
    folder: 'Umgebung in diesem Ordner öffnen, mehrfach möglich',
    remoteFlag:
      'Remote Control einschalten, solange dieses Terminal offen ist; ohne „--folder“ mit den zuletzt offenen Projekten',
    /** `minimap serve` ohne `--remote`, aber mit dem Schalter der App (remote-control/369). */
    remoteWithApp:
      'Remote Control ist an: In der App ist „Beim Start von Minimap aktivieren“ gewählt. Ausschalten in Minimap unter Remote Control',
    pairFlag: 'Mit „--remote“: gleich einen Code zum Koppeln zeigen',
    /** Läuft der Kern schon, je Ordner eine Zeile; dahinter steht sein Pfad. */
    folderOpen: 'Ordner schon offen',
    folderClosed: 'Ordner nicht geöffnet, „--folder“ gilt nur beim Start des Kerns',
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
    },
    /** Das Menü im Terminal des Servers (remote-control/482). */
    menu: {
      title: 'Minimap-Server',
      since: (time: string) => `läuft seit ${time}`,
      remoteOn: 'an',
      remoteOff: 'aus',
      devices: (count: number) => (count === 0 ? 'kein Gerät gekoppelt' : `Geräte: ${count}`),
      problems: (warnings: number, errors: number) => `Protokoll: Warnungen ${warnings}, Fehler ${errors}`,
      log: {
        open: 'Protokoll live ansehen',
        title: 'Protokoll',
        levels: { error: 'Fehler', warn: 'Warnung', info: 'Info', debug: 'Debug' },
        all: 'alle Meldungen',
        filtered: 'nur Warnungen und Fehler',
        following: 'läuft mit',
        paused: (newer: number) => `angehalten, ${newer} neuere darunter`,
        empty: 'Noch keine Meldung',
        filterKey: 'w',
        keys: '↑ ↓ Bild ↑ Bild ↓ blättern · Ende läuft wieder mit · W nur Warnungen und Fehler · Esc zurück'
      },
      events: {
        open: 'Ereignisse live ansehen',
        title: 'Ereignisse',
        all: 'alle',
        filtered: 'ohne Kleinkram (Dateien, Git, Ticketinhalte)',
        following: 'läuft mit',
        paused: (newer: number) => `angehalten, ${newer} neuere darunter`,
        empty: 'Noch kein Ereignis seit dem Start',
        times: (count: number) => `(${count}-mal)`,
        filterKey: 'a',
        keys: '↑ ↓ Bild ↑ Bild ↓ blättern · Ende läuft wieder mit · A alle oder ohne Kleinkram · Esc zurück'
      },
      performance: {
        open: 'Leistung live ansehen',
        title: 'Leistung',
        all: 'alle Messungen',
        filtered: 'nur auffällige',
        following: 'läuft mit',
        paused: (newer: number) => `angehalten, ${newer} neuere darunter`,
        empty: 'Noch keine Messung',
        on: 'Schreibt alle 5 Sekunden mit, auch wenn du die Ansicht verlässt. S beendet das.',
        off: 'Schreibt gerade nicht mit. S startet das Leistungsprotokoll.',
        runs: 'Leistungsprotokoll: schreibt mit',
        started: (file: string) => `Leistungsprotokoll: ${file}`,
        columns: { load: 'Last', memory: 'Speicher', free: 'frei', chats: 'Chats', pause: 'längste Pause' },
        turnKey: 's',
        filterKey: 'w',
        keys: 'S starten oder beenden · ↑ ↓ Bild ↑ Bild ↓ blättern · Ende läuft wieder mit · W nur auffällige · Esc zurück'
      },
      pair: 'Gerät koppeln',
      pairWaits: 'Code wird geholt …',
      newCode: 'Neuen Code erzeugen',
      tooSmall: 'Für den QR-Code ist das Fenster zu klein',
      manage: 'Geräte und Rechte',
      turnOn: 'Remote Control einschalten',
      turnOff: 'Remote Control ausschalten',
      askOff: 'Remote Control ausschalten? Alle Handys verlieren die Verbindung.',
      right: (name: string, on: boolean) => `${name}: ${on ? 'erlaubt' : 'nicht erlaubt'}`,
      remove: 'Gerät entfernen',
      askRemove: (name: string) => `„${name}“ entfernen? Es braucht danach einen neuen Code.`,
      askTakeBack: (chat: string) => `Erlaubnisse im Chat „${chat}“ zurücknehmen?`,
      stop: 'Server beenden',
      askStop: 'Server beenden? Alle Handys verlieren die Verbindung.',
      stopping: 'Server wird beendet …',
      yes: 'Ja',
      no: 'Nein',
      back: 'Zurück',
      keys: '↑ ↓ wählen · Enter öffnen · Ziffer wählt direkt · Esc zurück · Strg+C beendet den Server'
    },
    /** Geräte des Servers am Terminal (remote-control/146). */
    remote: {
      commands: {
        pair: 'koppeln',
        on: 'einschalten',
        off: 'ausschalten',
        show: 'geräte',
        allow: 'erlaube',
        forbid: 'verbiete',
        remove: 'entferne',
        'take-back': 'zurücknehmen',
        help: 'hilfe'
      },
      /** Die Wörter hinter „erlaube“ und „verbiete“. */
      rights: { answer: 'antworten', start: 'starten' },
      rightNames: { answer: 'Freigaben beantworten', start: 'Sessions starten' },
      always: 'lesen und Nachrichten senden',
      help: (names: Record<string, string>, rights: Record<string, string>) =>
        `Befehle: ${names['pair']}, ${names['show']}, ${names['on']}, ${names['off']}, ${names['allow']} oder ${names['forbid']} <Nummer> <${rights['answer']}|${rights['start']}>, ${names['remove']} <Nummer>, ${names['take-back']} <Nummer>, ${names['help']}`,
      devices: 'Geräte',
      none: 'Kein Gerät gekoppelt',
      unnamed: 'Gerät',
      paired: 'Gerät gekoppelt',
      address: 'Adresse',
      code: 'Code',
      /** Zum Vergleichen mit dem Zertifikat, das der Browser am Handy zeigt. */
      fingerprint: 'Zertifikat · SHA-256',
      lasts: 'gilt 30 Minuten für ein Gerät',
      unclear: 'Nichts geändert',
      off: 'Remote Control ist aus, wieder an mit',
      alsoOn: 'Auch in der App eingeschaltet',
      unanswered: 'Danach kann niemand mehr Rückfragen beantworten',
      left: 'Erlaubnisse gelten noch',
      leftRemoved: 'entferntes Gerät',
      problems: {
        gone: 'Kein Gerät mit dieser Nummer, nichts geändert',
        closed: 'Remote Control ist aus, nichts geändert',
        failed: 'Remote Control nicht eingeschaltet',
        'not-granted': 'Nicht gespeichert, Recht nicht erteilt',
        'not-saved': 'Entzogen, aber nicht gespeichert: nach einem Neustart gilt es wieder'
      }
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
      'Nach einem Neustart hält diese Anfrage auch „see“ auf, bis sie beantwortet ist.'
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
    'human-only': 'nur für den Menschen, im Fenster von Minimap',
    /** Das Bild ließ sich nicht in die Datei aus `--out` schreiben. */
    'out-failed': 'Bild nicht geschrieben',
    'app-not-running': 'Minimap läuft nicht, Start mit „minimap serve“',
    'app-not-found': 'Programm der App nicht gefunden',
    'linux-root': 'Minimap unter Linux als gewöhnlicher Nutzer starten, nicht als root',
    'start-failed': 'Kern nicht gestartet',
    'start-timeout': 'Kern nicht rechtzeitig bereit',
    'core-ended': 'Kern unerwartet beendet',
    'core-running': 'Kern läuft schon, „--remote“ gilt nur beim Start: Remote Control in Minimap einschalten',
    'remote-unavailable': 'Remote Control lässt sich in dieser Version noch nicht am Terminal freigeben',
    'remote-failed': 'Remote Control nicht freigegeben',
    'listen-failed': 'lokale Tür nicht geöffnet',
    'access-list-failed': 'lokale Tür nicht geschützt',
    'file-failed': 'Datei der lokalen Tür nicht geschrieben',
    'session-running': 'eine Session läuft',
    'program-running': 'in einem Terminal läuft ein Programm',
    'work-running': 'eine Erweiterung oder ein Workflow arbeitet noch',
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
    'ambiguous-name': 'mehrere Client-Tokens heißen so, --folder oder --client=<Kennung> ergänzen',
    'not-loaded': 'Client-Tokens nicht gelesen',
    'write-failed': 'nicht gespeichert',
    /** Dieselben Wörter wie an der Rückfrage (`serve.question`). */
    'not-recorded': 'Nichts erteilt, Journal der Erteilungen nicht beschreibbar',
    'revoke-not-saved': 'widerrufen, aber nicht gespeichert: nach einem Neustart gilt das Client-Token wieder'
  }
}
