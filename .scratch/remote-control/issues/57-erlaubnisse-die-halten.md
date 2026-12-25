# 57: Erlaubnisse, die im Hauptchat halten

**What to build:** Im Hauptchat fragt der Agent nicht mehr bei jedem Befehl; was man erlaubt hat, gilt so lange, wie man es erwartet.

**Type:** task

**Blocked by:** None

**Status:** needs-info: Der Nutzer entscheidet, wie weit eine Erlaubnis reicht (siehe unten).

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 12, 13, 16, 20, 43

**Anforderungen:** A1

## Anlass

Vom Nutzer am 25.12.2026: „die approvals im main chat scheinen nicht korrekt zu funktionieren. Ich werde immer gefragt und es sprint zwischen den buttons. Generell fühlt sich die seite sluggish an. Manchmal verschwindet der seiten titel. Inhalte laden oft spät rein, es gibt viel flash of content und wenig user feedback. Auch die UI beäuchte noch etwas polishing“

Das ständige Fragen folgt aus den Entscheidungen, es ist kein Fehler einer einzelnen Stelle:

- „Für diese Session erlauben“ gilt bei Befehlen nur für genau denselben Text (`native-grants.ts`, Entscheidung 12). Der Agent schreibt fast jeden Befehl neu.
- „Alles erlauben“ endet mit dem Schließen des Chats und wird nie gespeichert (Entscheidung 16). Der Hauptchat geht nach seinem Ende aber weiter (20), dann wieder mit Rückfragen, etwa nach einem Neustart der App.

## Zu entscheiden

1. Gilt „Alles erlauben“ im Hauptchat über sein Ende und einen Neustart hinaus, bis man „Wieder fragen“ wählt? Das ändert Entscheidung 16.
2. Sollen lesende Befehle im Projekt (etwa `git status`, `ls`) ohne Rückfrage laufen? Das ändert Entscheidung 12 und braucht eine sichere Erkennung, auch bei verketteten Befehlen.

## Abnahmekriterien

- [ ] Die gewählte Reichweite steht als Entscheidung im Plan und ist umgesetzt.
  - Prüfung: critical · Unit-Test mit Ende, Fortsetzen und Neustart · manual
- [ ] Im Chat ist jederzeit zu sehen, ob er gerade fragt oder alles erlaubt, und es lässt sich dort umschalten. Endet eine Erlaubnis, sagt er es.
  - Prüfung: standard · Komponententest · manual
- [ ] Fragen an den Nutzer und das Recht „Freigaben und Terminaleingaben“ gelten unverändert.
  - Prüfung: critical · Unit-Test · manual

## Comments
