---
stage: verify
---

# 200: Schreiben im Worktree wird ohne Anfrage abgelehnt

**What to build:** Ein Chat im Hauptordner kann keine Datei unter `.claude/worktrees/` schreiben oder ändern: Minimap lehnt sofort ab, ohne Anfrage und auch bei „Alles erlauben“.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-001 · Verwandt: 27, 57 („Alles erlauben“)

## Was passiert

Ein Chat im Hauptordner kann keine Datei unter `.claude/worktrees/` schreiben oder ändern: Minimap lehnt sofort ab, ohne Anfrage und auch bei „Alles erlauben“.

Der Agent bekommt nur „Permission denied“. Er kann nicht erkennen, ob der Nutzer oder die App abgelehnt hat, und fragt deshalb beim Nutzer nach. Beobachtet am 26.12.2026 in zwei Chats, die Dateien in einem Worktree anlegen sollten.

## Was passieren sollte

Dateien in einem Worktree des Projekts lassen sich wie andere Projektdateien schreiben: mit „Alles erlauben“ sofort, sonst nach einer Anfrage. Lehnt Minimap selbst ab, steht der Grund im Chat und in der Antwort an den Agenten.

**Nutzen:** Mehrere Chats können über Dateien in einem Worktree zusammenarbeiten, ohne dass der Nutzer am Handy vermitteln muss.

## Schritte zum Nachstellen

1. Ein Projekt mit einem Worktree unter `.claude/worktrees/<name>` öffnen.
2. Einen Chat im Hauptordner starten und „Alles erlauben“ wählen.
3. Den Agenten mit dem Werkzeug `Write` eine neue Datei `.claude/worktrees/<name>/notiz.md` anlegen lassen.
4. Der Aufruf endet mit „Permission denied“, eine Anfrage erscheint nicht.

## Ursache

**Belegt (im Code gelesen, Stand `861968f205`):**

- `target()` in `src/main/adapters/claude-native/decisions.ts:134` verwirft jeden Pfad, der unterhalb des Arbeitsordners einen Teil `.git`, `.claude` oder `.claude.json` enthält. `.claude/worktrees/<name>/…` fällt darunter.
- `control()` (Zeile 206 bis 210) antwortet dann direkt mit einer Ablehnung und meldet keine Anfrage. „Alles erlauben“ beantwortet nur gemeldete Anfragen und kommt deshalb nicht zum Zug.
- Der Text ist fest: `claude.result.denied`, „Permission denied“. Einen Grund enthält er nicht.
- `Bash` geht durch `shellRequest()`, das keine Pfade prüft. Derselbe Schreibvorgang gelang per Befehl.
- Die Zeile mit der Sperre steht gleich in `0c94a0c1df`, dem zuletzt gestarteten Stand der App.

**Vermutet:**

- Die Sperre soll Einstellungen, Hooks und Git-Daten schützen; Worktrees unter `.claude/` wurden dabei nicht bedacht.
- Mit dem Arbeitsordner direkt im Worktree tritt der Fehler nicht auf, weil `.claude` dann nicht im relativen Pfad steht.
- Ungeprüft ist, ob die Claude CLI nach der Zustimmung selbst noch Schreiben unter `.claude/` ablehnt.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach und besteht nach der Korrektur; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: critical · Unit-Test, dazu einmal mit der echten CLI · manual
- [x] `Write` und `Edit` in `.claude/worktrees/<name>/…` laufen mit „Alles erlauben“ ohne Rückfrage und lösen sonst eine Anfrage am Rechner und am Handy aus.
  - Prüfung: critical · Unit-Test für beide Werkzeuge, mit und ohne „Alles erlauben“ · manual
- [x] Gesperrt bleiben `.git`, `.claude.json` und alles andere unter `.claude`, auch innerhalb eines Worktrees, etwa `.claude/settings.json` und `.claude/worktrees/<name>/.claude/settings.json`.
  - Prüfung: critical · Unit-Test je Pfad, auch mit anderer Groß- und Kleinschreibung · manual
- [x] Pfade mit `..`, Verweise und Mehrfachverlinkungen werden im Worktree weiter abgelehnt.
  - Prüfung: critical · Unit-Test · manual
- [x] Lehnt Minimap ohne Anfrage ab, nennt die Antwort an den Agenten den Grund und sagt, dass nicht der Nutzer abgelehnt hat; der Chat zeigt den Grund am Rechner und am Handy.
  - Prüfung: standard · Unit- und Komponententest · manual

## Comments

- 26.12.2026, Feedback: Annahme: Die Ausnahme gilt nur für `.claude/worktrees/<name>/`, der übrige Schutz bleibt auch bei „Alles erlauben“. Bis zur Korrektur geht der Weg über einen Befehl oder einen Chat, der im Worktree startet (Letzteres ungeprüft).
- 26.12.2026, Projektleitung: angenommen und freigegeben. Die Annahme zur Ausnahme nur für `.claude/worktrees/<name>/` gilt.
- 26.12.2026, Umsetzung: Gebaut. Die Ausnahme steht in `isProtected` (`claude-native/decisions.ts`) und gilt nur für Dateien ab `.claude/worktrees/<name>/`; darin greift derselbe Schutz noch einmal. Ein Aufruf, den Minimap selbst ablehnt, trägt jetzt den Grund (`refusal` am Werkzeug, `claude.result.refused.*` an den Agenten), auch wenn der Nutzer schon zugestimmt hatte und erst die Prüfung der Datei scheitert. Mit der echten CLI (2.1.358) und den Schaltern der App geprüft: `Write` und `Edit` unter `.claude/worktrees/x/` gelingen nach der Zustimmung. „Alles erlauben“ beantwortet jede gemeldete Dateianfrage (vorhandener Test in `native-grants.test.ts`). Offen: Nachstellen in der laufenden App nach ihrem nächsten Start.
- 26.12.2026: CI `Entwurf grün` auf `28a6651874` (https://github.com/MichaelKayos/Minimap/actions/runs/51967831018). Offen: die Schritte von oben in der laufenden App, sobald sie auf diesem Stand läuft.
