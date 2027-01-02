# 126: Umbenennen, Archivieren, Wiederherstellen und Löschen im Session-Dienst

**What to build:** Namen, Archiv und Löschen einer Session führt der Session-Dienst für jede Art an einer Stelle. Einen arbeitenden Chat hält er vorher an; ein begonnenes Löschen führt er nach einem Absturz zu Ende.

**Type:** task

**Blocked by:** 108

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 2 · Entscheidungen 374, 378, 381, 400, 402

**Anforderungen:** A9, A24, A25, A28

**Oberfläche:** Solange die UX pausiert, nur vorhandene Bausteine; was eine neue Ansicht braucht, parkt mit der Frage.

Heute steht `renameSession` neben `overview.rename` und `archiveSession` neben `nativeArchive` (`src/main/sessions/native-archive.ts`). Ein Archiv nimmt nur beendete Sessions, und `deleteHistory` lehnt eine laufende mit `busy` ab.

Beim Löschen sind bis zu drei Orte beteiligt: `native-sessions.json`, der Anbieter und der Eintrag im Register. Den Ablauf beschreibt der Entwurf [Session-Dienst](../../architecture/specs/session-dienst.md), Abschnitt „Unklare Sessions, Anhalten und Löschen“.

## Abnahmekriterien

- [ ] Umbenennen, Archivieren, Wiederherstellen und Löschen sind je eine Methode des Dienstes mit geschlossenen Gründen. Die dritte Liste aus 103 ist danach leer bis auf den Dienst.
  - Prüfung: critical · Regeltest aus 103; Test je Methode und Art · manual
- [ ] Der Name steht im Eintrag. Eine laufende Terminal-Session benennt nur das Fenster um (E115).
  - Prüfung: standard · Test je Art und Aufrufer · manual
- [ ] Arbeitet der Chat, fragt Minimap vor dem Archivieren oder Löschen einmal, hält ihn dann an (108) und archiviert oder löscht erst danach. Lässt er sich nicht anhalten, geschieht nichts (E400).
  - Prüfung: critical · Test je Art: Ja, Nein, Prozess endet nicht; Eintrag und Verlauf danach verglichen · manual
- [ ] Das Löschen speichert zuerst den Vermerk „wird gelöscht“ am Eintrag, dann gehen Verlauf, Gespräch beim Anbieter (falls gewählt) und Eintrag. Nach einem Absturz führt der nächste Start es zu Ende; ein halb gelöschter Chat lässt sich nicht fortsetzen.
  - Prüfung: critical · Test mit Abbruch vor und nach jedem Schritt; zweimaliger Neustart · manual
- [ ] Das Gespräch beim Anbieter bleibt; nur eine ausdrückliche Wahl des Nutzers löscht es mit (E378). Kann der Anbieter das nicht, sagt die Antwort es. Bei Ollama liegt das Gespräch in Minimap selbst und geht immer mit (E402).
  - Prüfung: critical · Test je Anbieter mit und ohne Wahl · manual
- [ ] Eine ältere App bewahrt den Vermerk (102) und zeigt einen halb gelöschten Chat wieder an. `docs/breaking-changes.md` nennt das.
  - Prüfung: standard · Test des Rückwegs; Eintrag im Dokument · manual

## Comments

- 2026-12-28: Aus 108 abgetrennt nach dem Gegenlesen des Architekten.
- 2026-12-30: Für native Chats ist das Löschen mit Vermerk und Aufräumen nach einem Abbruch schon gebaut (ADR 0067, remote-control/382). Der Vermerk liegt beim Speicher der Chats, nicht am Eintrag des Registers. Dieses Ticket ruft den Weg auf und baut keinen zweiten; das vierte Kriterium ist bei der Triage anzupassen. Siehe [Entwurf](../../architecture/specs/session-dienst.md).
