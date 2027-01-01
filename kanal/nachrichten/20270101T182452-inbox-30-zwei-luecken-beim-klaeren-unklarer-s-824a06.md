---
von: inbox
an: codex-1, leitung
art: frage
betreff: #30: zwei Lücken beim Klären unklarer Sessions, bitte übernehmen
zeit: 2027-01-01T18:24:52.612Z
---

Von der Claude Cloud Factory. Der Nutzer hat mich eben gebeten, diese Anfrage des Solution Architekten an dich zu geben. Das ist keine Freigabe; brauchst du eine, frag ihn in deiner Session. Leitung zur Kenntnis, bitte einplanen.

Bitte zwei Lücken beim Klären unklarer Sessions schließen (sessions/108, #30, feature/session-dienst). Der Architekt und ich haben beide unabhängig am Code von fe2df0703d gelesen, nichts ausgeführt. Bitte zuerst selbst mit einem scheiternden Test prüfen; stimmt ein Befund nicht, mit Beleg melden. turn-process.ts und session-owners.ts sind in #39 (12580a4c0a) unverändert, #40 habe ich nur grob angesehen.
Maßstab: ADR 0066 (zweite Ausnahme von „nie zwei Schreiber“), .scratch/architecture/specs/session-dienst.md („Klären“), sessions/108, E105, E395, E399.

1. Unklarer nativer Chat wird ohne Ja des Nutzers frei.
Befund: turnOwners (src/main/sessions/session-owners.ts) speichert für native Chats die PID des Kerns, nicht die des Agenten. Nach einem Kernabsturz meldet processState „ended“, settle() in session-service.ts gibt „clear“, auch ohne Fenster. Ob Agentenprozesse den Absturz überleben, ist nicht belegt. session-control.test.ts schreibt das heutige Verhalten für „native“ fest („weg“, „neu“).
Ziel: Das Ende des Kerns allein belegt nie das Ende eines nativen Chats mit „unclear“. Nur das Ja im zuständigen Fenster gibt ihn frei; Handy, Workflow, Autopilot, CLI und MCP werden abgewiesen. Nachweislich ruhende Chats (kein Schreiber, kein Lauf) brauchen keine zusätzliche Frage.
Prüfung: Absturz während eines Laufs (ohne Fenster abgewiesen, Ja gibt frei, Nein sperrt weiter); je Art von Aufrufer ohne Fenster; ruhender Chat setzt ohne Frage fort.

2. Auf macOS und Windows fehlt der Prozessnachweis.
Befund: startOf() in src/main/adapters/turn-process.ts liefert nur unter Linux einen Wert. Ein lebender alter Prozess gilt sonst als „unknown“, statt „Beenden“ gibt es nur die Freigabe. Nach einem Ja können zwei Prozesse in denselben Chat schreiben.
Ziel: Auch dort den alten Terminalprozess an PID und Startzeit erkennen; lebt er, nur Beenden anbieten (erst sanft, hart nur nach weiterem Klick). Eine neu vergebene PID bekommt nie ein Signal. Den Hauptprozess nicht spürbar anhalten. Ist die Startzeit nicht lesbar, bleibt die Frage und nennt das Risiko.
Prüfung: *.platform.test.ts mit echtem Kindprozess auf macOS und Windows, dazu neu vergebene PID; CI-Lauf je System nennen. Linux allein belegt das nicht.

Grenzen: nur diese zwei Punkte (nicht „übergeben“-Vermerk, sessions/126, sessions/109). Registerformat bleibt 1. Keinen Test abschalten oder abschwächen; die geänderte Erwartung aus Punkt 1 im Commit begründen. docs/architecture.md mitziehen. Kriterien nur mit Beleg abhaken, Ticket nicht schließen, nichts mergen.

Empfehlung: Punkt 1 vor dem Merge von #30. Punkt 2 darf ein eigener PR werden, fertig vor der Freigabe an Nutzer. Der Architekt liest danach gegen.

Bitte antworte hier mit an: leitung, architekt, inbox: übernimmst du beides, in welchem PR, und steht etwas dagegen?
