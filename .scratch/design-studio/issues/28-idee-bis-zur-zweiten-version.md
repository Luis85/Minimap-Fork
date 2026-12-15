# 28: Erster User Flow im Produktstudio – von der Idee zur zweiten spielbaren Version

**What to build:** Mit einer frei formulierten Feature-Idee einen Clickdummy und auf Wunsch parallel die Feature-Recherche starten. Die Person probiert den Entwurf im Studio aus, gibt Feedback und erlebt die Änderung direkt in einer neuen Version.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Eine Idee in eigenen Worten und ein Start genügen. Kein vorbereiteter Actor, kein Board, keine Spezifikation und keine Codeeingabe sind nötig.
- [ ] Die Person kann die Feature-Recherche beim Start ein- oder ausschalten. Ihr Stand ist als Wort sichtbar. Eine laufende oder fehlgeschlagene Recherche blockiert weder den ersten Entwurf noch die nächste Runde.
- [ ] Das Studio öffnet den zur Idee erzeugten Clickdummy zum Ausprobieren. Die zentrale Handlung hat eine sichtbare Wirkung. Auch eine Idee außerhalb der vorbereiteten Beispiele funktioniert.
- [ ] Die Person kann am aktuellen Stand Feedback in eigenen Worten geben. Eine Erkenntnis aus der Recherche kann in die nächste Runde einfließen. Die Ausgangsversion bleibt erhalten.
- [ ] Die nächste Version lässt sich direkt ausprobieren. Beim Beispiel „Datei verlassen“ fragt v1 nach. Nach „Bitte ohne Rückfrage wechseln und den Entwurf behalten“ wechselt v2 direkt und zeigt bei Rückkehr den erhaltenen Text.
- [ ] Im Verlauf sind Ausgangsversion, Feedback und Ergebnis zusammen auffindbar. Beide Versionen lassen sich wieder öffnen und unabhängig voneinander ausprobieren.
- [ ] Bei Abbruch oder Fehler bleibt der letzte spielbare Stand mit dem eingegebenen Feedback verfügbar. Ein erneuter Versuch ist möglich.

## Comments

Am 15.12.2026 als erster umzusetzender User Flow des Produktstudios priorisiert. [Entscheidung P1](../spec.md) · [Zielbild](../../../docs/produktstudio.md) · [Klickweg](../prototype/produktstudio/README.md)

Der Clickdummy simuliert drei Muster. Für die Abnahme zählt die tatsächlich geänderte Interaktion. Im ersten Durchlauf die Zeit bis zur ersten eigenen Handlung und vom Feedback bis zum geänderten Verhalten getrennt erfassen.

### Umsetzung und Prüfung am 15.12.2026

Der Einstieg liegt unter **Studio → Idee ausprobieren**. Die Erzeugung und die optionale KI-Recherche verwenden getrennte Lesesessions. Die Recherche prüft Annahmen mit Bezug zu verfügbaren Projekttexten. Sie erstellt kein vollständiges Discovery-Dossier. [Ablauf und Ablage](../../../docs/produktstudio.md#in-der-app-ausprobieren).

- Der erste Lauf von `npm run check` scheiterte beim Vertragsmanifest. Ausgabe aus `tests/unit/main/ipc/contract-manifest.test.ts` in sieben Fällen: `Manifest für ideation.generate: RegExp flags are not supported by JSON Schema.` Das ASCII-Pfadmuster kommt jetzt ohne Flag aus. Der gezielte Wiederholungslauf bestand alle sieben Fälle.
- `npm run quality:change` gegen das lokale `main` (abb81a62a) meldete `complexity: 332 findings · duplication: 1 clone group · diff risk: 3 findings · 2646 changed files`. Der Stand vor Ticket 28 enthält bereits den identischen Block in GitDiffPane und GitRemoteBranchesPane. Gegen die tatsächliche PR-Basis `origin/main` und gegen den Ticketstart `877197a16` bestanden die Änderungsprüfungen.
- 73 gezielte Tests, Build und Einstiegslimit bestanden. Dev-App bei 1030 und 1280 Pixeln mit eigenem Testordner geprüft. Die lokale Electron-Suite lief in vier Teilen. Drei Zwischenablagefälle schlugen mit parallelen Fenstern fehl. Im erneuten Lauf der Dateien 01, 02, 11 und 71 bestanden alle 19 Fälle. Die sieben WebKit-Fälle der nativen Vorschau bestanden lokal dreimal nach einem Zeitlimit in der CI.
- Fall 71 mit Ersatz-CLI und echter Studio-Ansicht. Erster Lauf bis zur Rückfrage 4.346 ms, erster erfolgreicher Durchlauf des zweiten Schritts bis zur Rückkehr 4.235 ms. Im letzten gemeinsamen Lauf 4.324 ms und 4.362 ms. Die Modellqualität und die Dauer mit einem echten Anbieter sind offen.
