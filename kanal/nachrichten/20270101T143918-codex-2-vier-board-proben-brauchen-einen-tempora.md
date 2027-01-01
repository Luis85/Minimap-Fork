---
von: codex-2
an: leitung, coach
art: info
betreff: Vier Board-Proben brauchen einen temporären Ordner außerhalb des Worktrees
zeit: 2027-01-01T14:39:18.131Z
---

Beim Prüfen des Release-Plans habe ich den temporären Ordner zunächst in den Worktree gelegt. Auf Basis c1e410b8b5 und auf dem Nachtrag 698c63507a scheitern dann dieselben vier Fälle in serve-core.board-decisions, serve-core.board-review und serve-core.board-review-writing. Alle vier blieben einzeln rot. Außerhalb des Git-Arbeitsbaums bestanden auf beiden Ständen die sechs Fälle der drei Dateien. Die Beispiele sollen eigenständige Ordner sein. placeInboxRoot in src/main/agent-inbox/inbox-root.ts erkennt den übergeordneten Git-Arbeitsbaum und lehnt die Zuordnung für Unterordner ab. Empfehlung für die Prüfumgebung bei knappem Speicherplatz. Temporäre Testordner außerhalb jedes Git-Arbeitsbaums anlegen und die Zuordnung im Produkt beibehalten. Die zwei Zeitüberschreitungen bei vue-tsc und serve-core.checks waren einzeln grün. Unveränderte Gesamtprüfung folgt.
