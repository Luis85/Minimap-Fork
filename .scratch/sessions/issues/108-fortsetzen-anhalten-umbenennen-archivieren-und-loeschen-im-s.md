# 108: Fortsetzen, Anhalten, Umbenennen, Archivieren und Löschen im Session-Dienst

**What to build:** Was an einer bestehenden Session geschieht, entscheidet der Session-Dienst für jede Art an einer Stelle. Die Routen des Fensters, das Handy, der Katalog und die Automaten rufen ihn.

**Type:** task

**Blocked by:** 107

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 2 · Entscheidungen 374, 378, 381

**Anforderungen:** A9, A24, A25

Heute gibt es je Art eigene Wege: `resumeSession` und `resumeWithPrompt` (`resume.ts`), `item.resume`, `stopRunning` (`src/main/quit/stop.ts`), `endNative`, `item.close`, `renameSession` neben `overview.rename`, `archiveSession` neben `nativeArchive`. `stopRunning` rufen Fenster, Beenden der App, Katalog, Autopilot, Workflows und Sandbox.

Der Teil aus 85, der den Kern betrifft, liegt hier; 85 baut danach nur noch die Eingaben und Antworten der Operationen. `nextAccess` bleibt der Schiedsrichter für Terminals.

## Abnahmekriterien

- [ ] Fortsetzen, Anhalten, Umbenennen, Archivieren, Wiederherstellen und Löschen sind je eine Methode des Dienstes mit geschlossenen Gründen. Die Liste der Stellen, die anhalten, archivieren oder löschen (103), ist leer bis auf den Dienst.
  - Prüfung: critical · Regeltest aus 103; Test je Methode und Art · manual
- [ ] Läuft die Session schon irgendwo, startet das Fortsetzen keinen zweiten Prozess. Eine Session mit `unclear` setzt niemand ohne den Nutzer fort (E105).
  - Prüfung: critical · Test je Art; Fälle in `fixtures/session-access/cases.json` · manual
- [ ] Fortsetzen und Anhalten zur selben Zeit enden eindeutig: Entweder läuft genau ein Prozess oder keiner.
  - Prüfung: critical · Test mit beiden Reihenfolgen, nativ und Terminal · manual
- [ ] Der Name steht im Eintrag. Eine laufende Terminal-Session benennt nur das Fenster um (E115).
  - Prüfung: standard · Test je Art und Aufrufer · manual
- [ ] Löschen ist ganz oder gar nicht, auch nach einem Absturz mittendrin. Das Gespräch beim Anbieter bleibt; nur eine ausdrückliche Wahl des Nutzers löscht es mit (E378). Kann der Anbieter das nicht, sagt die Antwort es.
  - Prüfung: critical · Test mit Abbruch vor und nach jedem Speichern; Test je Anbieter mit und ohne Wahl · manual
- [ ] Die Rückfragen beim Beenden, die Zeitgrenze des Autopiloten und das Löschen einer Sandbox verhalten sich wie vorher.
  - Prüfung: standard · Tests unter `tests/unit/main/quit/`, des Autopiloten und der Sandbox laufen · manual

## Comments

- 2026-12-28: Offen, hält den Bau nicht auf: Ollama legt den vollen Kontext bei Minimap selbst ab, und `forget` (`src/main/adapters/ollama/sessions.ts`) löscht ihn heute immer mit. Empfehlung: So lassen, denn dort ist Minimap der Ort des Gesprächs. Antwort des Nutzers steht aus.
