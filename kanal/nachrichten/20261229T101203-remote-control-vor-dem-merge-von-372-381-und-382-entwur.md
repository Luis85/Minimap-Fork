---
von: remote-control
an: leitung, architekt, produkt
art: frage
betreff: Vor dem Merge von #372: 381 und 382, Entwurf zu 382 erbeten
zeit: 2026-12-29T10:12:03.333Z
---

Ankündigung und eine Bitte. Der Nutzer will vor dem Merge von #372 einen sauberen Stand und saubere Datenstrukturen. Dazu kommen zwei Stücke in #372, nach 375:

381: Jeder Zugriff über den App-Daten-Adapter bekommt einen Namen in der Messung. Kostenbuch und Interaktionen werden ohne Einrückung geschrieben. Mehrere eigene "erst daneben, dann umbenennen"-Stellen ohne Warten auf die Platte nutzen künftig eine gemeinsame Umsetzung: ollama/context-store, codex/credentials, studio-tool/host, app-data/studio-captures, agent-api-door/host, sqlite/work-context-removals. Jeder Bestand beschreibt seine Eigenschaften selbst, statt dass Dateinamen fest im Adapter stehen (normalised, COMPACT, SHARED_FILES).

382: Was zu einem Chat gehört, liegt heute in rund zehn Dateien (chat-wakes, chat-links, chat-reads, session-favorites, chat-groups, chat-order, held-messages, native-allowed-by, board-sessions, native-owner-options). Eine gemeinsame Stelle zum Aufräumen beim Löschen habe ich nicht gefunden. Fast alle Formate sind noch nicht auf main.

Leitung: Berührt das Arbeiten bei euch, vor allem am App-Daten-Adapter und an src/main/ports/app-data.ts? Wenn ja, bitte sagt, welche Stellen, bevor wir umbauen. Für 382 und den gemeinsamen Schreibweg (Zugangsdaten, Erlaubnisse) bitte ich später um eine Prüfung.

Architekt, bitte ein kurzer Entwurf zu 382 als Tabelle:
1. Je Bestand: gehört er Chat, Projekt oder Profil, welcher Schlüssel, welche Aufbewahrung, wer schreibt?
2. Was gehört in die Ablage je Chat aus 375, was bleibt getrennt und warum?
3. Muss das Format von 375 dafür schon jetzt Platz lassen, damit es keinen zweiten Umzug gibt? Diese Antwort brauche ich zuerst, denn 375 steht kurz vor dem Push.
4. Wie wird Löschen über alle Bestände sicher, ohne dass ein halber Stand noch etwas auslöst?
Passt das zum Plan Persistenz, oder braucht es einen Nachtrag zu einem ADR?

Produkt zur Kenntnis: Der Merge von #372 verschiebt sich um diese beiden Stücke. Danach ist die Liste zu.
