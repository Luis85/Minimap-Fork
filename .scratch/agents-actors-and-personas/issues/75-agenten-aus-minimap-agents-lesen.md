# 75: Agenten aus `.minimap/agents/` lesen

**What to build:** Die Agent-Runtime liest die Agenten einer Umgebung aus dem Projektordner, in beiden Formen des Profils, und führt sie als untätige Einträge.

**Type:** task

**Blocked by:** 74, 71, workflow-board/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 35, 36, 48, 97, 154

**Anforderungen:** A16

## Abnahmekriterien

- [ ] Ein Agent als Datei `.minimap/agents/<id>.md` und einer als Ordner mit `profile.md` erscheinen in der Agenten-Verwaltung; ein ungültiges Profil erscheint mit einem Grund als Wort und startet nichts.
  - Prüfung: standard · Test mit Fällen unter `fixtures/agents/` · manual
  - Beleg: test · Vitest grün, project-agents.test.ts liest beide Formen unter `fixtures/agents/project/` und nennt Fehler ohne Profiltext in der Übersicht · fd4c6f62a2
- [ ] Der Ordner trägt `profile.md`, `tree.json`, `memory/*.md` und `tools/<name>/`; fehlt `tree.json`, gilt der mitgelieferte Baum. Ein Baum mit unbekanntem Knoten ergibt „Verhalten fehlerhaft“ als Wort.
  - Prüfung: standard · Test je Fall · manual
  - Beleg: test · Vitest grün, project-agents.test.ts prüft Namen aus memory und tools, eigenen und fehlenden Baum, unbekannte Knoten, Syntaxfehler und Verweis · fd4c6f62a2
- [ ] Gibt es beide Formen für dieselbe Kennung, zeigt Minimap „doppelt“ als Wort, und der Agent ruht.
  - Prüfung: critical · Test mit beiden Formen · manual
  - Beleg: test · Vitest grün, profile-writer.test.ts sperrt doppelte Kennungen vor der Zustellung und beim Bearbeiten. project-agents.test.ts zeigt den Grund in der Übersicht · fd4c6f62a2
- [ ] Minimap verschiebt bestehende Dateien nie von selbst (E48).
  - Prüfung: critical · Test: Nach dem Lesen ist der Ordner unverändert · manual
  - Beleg: test · Vitest grün, project-agents.test.ts vergleicht Dateien und Ordner vor und nach dem Lesen. profile-writer.test.ts bearbeitet eine bestehende Einzeldatei am alten Ort · fd4c6f62a2
- [ ] Legt Minimap den Ordner eines Agenten an, schreibt es eine `.gitignore` hinein, die `journal/` und `work/` ausnimmt.
  - Prüfung: standard · Test: neuer Agent, Datei vorhanden · manual
  - Beleg: test · Vitest grün, profile-writer.test.ts prüft die Ausnahmen bei Neuanlage, project-agents.test.ts beim ersten Takt · fd4c6f62a2
- [ ] Ein gelesener Agent führt nichts aus, bis er aktiviert ist.
  - Prüfung: critical · Test: geklonter Ordner mit Agent, kein Lauf, kein Takt · manual
  - Beleg: test · Vitest grün, project-agents.test.ts öffnet ein geklontes Projekt ohne Aktivierung. Kein Chat, kein Lauf, kein Takt, kein Journal · fd4c6f62a2

## Comments

- 2026-12-27: Leser und Übersicht in `8b95ab1d3c`, gemeinsamer Stand `8df6973e1a`, Inbox in `fd4c6f62a2`. E48 und E154 gelten auch für neue Profile aus Vorlagen. Beim Bearbeiten bleibt der Speicherort erhalten. Die Freigabe für Inbox-Rollen bleibt unverändert. Ein Projektprofil mit Kennung `assistant` belegt seine Adresse auch bei ungültigem Inhalt (siehe `docs/breaking-changes.md` und `.scratch/architecture/reviews/agent-im-composer.md`). Ein reiner Journalordner belegt sie gemäß E252 nicht.
- 2026-12-27: Linux, `vitest run --maxWorkers=1 --testTimeout=30000` für `tests/unit/main/{agent-inbox/profile-writer,agent-inbox/exchange,agent-profiles/read,ipc/plugins/inbox/agent-chats,app/inbox-stdio,agents/project-agents}.test.ts` in Teilläufen, 54 Tests grün. Zuvor verhinderte EPERM den Unix-Socket der Inbox. Zwei Chats überschritten unter Last fünf Sekunden. Vier stdio-Tests meldeten vor dem Start `conflict` wegen `/tmp/.git`. Mit lokalem Socket, 30 Sekunden und `TMPDIR=/dev/shm` für stdio grün. Auf `8b95ab1d3c` zusätzlich 32 Tests in `agents/runtime` und `agents/runtime-profile` grün. Anzeige der Gründe im Fenster und die vollständige Prüfung folgen bei der Zusammenführung.
- 27.12.2026 · Die Verwaltung zeigt beide Formen und den Grund für inaktive Einträge. Nach der Gegenprüfung verwenden Bearbeiten und Öffnen denselben Pfad. Die Erteilungsauswahl berücksichtigt nur eindeutige, gültige Profile. Ein Verweis neben einem gültigen Profil sperrt die Adresse und erscheint als ungültig. Die Prüfung in `8db3657b32` deckt auch die Kombination mit beiden Speicherformen ab.
- Linux mit einem Worker, 237 Tests im gemeinsamen Lauf. Der E2E-Fall `jobs/09-agenten-koordinieren/agenten-anlegen.e2e.mjs` bestand mit Ersatzanbietern. Nach der letzten Korrektur der Verweise bestanden die elf Fälle in `project-agents.test.ts`. Die abschließende Paketprüfung steht aus.
