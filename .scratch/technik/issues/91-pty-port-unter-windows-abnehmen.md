# 91: PTY-Port unter Windows abnehmen

**What to build:** Die Tickets 53, 69, 70 und 81 ändern den Weg der Terminals unter Windows, wurden aber auf einer Linux-Maschine gebaut und dort nur gegen Fakes geprüft. Dieses Ticket ist die Abnahme auf einer Windows-Maschine.

**Type:** review

**Blocked by:** 69, 70, 81

**Status:** ready-for-human — braucht eine Windows-Maschine

Bezug: [Review](../../../docs/review/tauri-readiness.md), Abschnitt C. Plan: [Tauri-Bereitschaft](../specs/tauri-readiness.md).

## Entwurf

- `npm run check:full` unter Windows (E2E und Paket).
- Die Konformitätssuite gegen den Windows-Adapter (`npm run test:pty`).
- Von Hand: Session anhängen und trennen, Stoppen, App beenden mit offenen Terminals (keine `attach`- oder `OpenConsole`-Prozesse danach), Helfer im Task-Manager beenden (Hinweis „Verbindung verloren“, Neustart des Helfers).
- `scripts/measure-pty-start.mjs` und `scripts/measure-terminal.mjs` vorher und nachher.

## Abnahmekriterien

- [ ] `npm run check:full` unter Windows grün; die Ausgabe steht unter „Comments“.
- [ ] Die Konformitätssuite läuft gegen den Windows-Adapter grün.
- [ ] Die Punkte von Hand sind geprüft und unter „Comments“ festgehalten.
- [ ] Die Messwerte liegen innerhalb der bisherigen Streuung.

## Comments

Koordinator, 8. Dezember 2026: Seit technik/53 schickt das Start-Terminal unter Windows bei einem zweiten Anlass zum Beenden (Bestätigung verlassen, Fenster schließt, Abbruch) kein `force` mehr; früher beendete der zweite `kill()` des Helfers den Prozess. Endet claude nach dem Schließen der Pseudokonsole nicht, läuft es bis zum Beenden der App weiter. Entscheidung des Nutzers: vorerst so lassen und erst ändern, wenn das Probleme macht. Bei der Abnahme prüfen, ob claude nach dem ersten Beenden zuverlässig endet und das Beenden der App nicht aufhält.

- 2026-12-12, Windows x64, Node 24, node-pty 1.2.0-beta.19, Claude Code 2.1.346. Vor der Integration des neuen Helfers unter CPU-Volllast im bereits vertrauten Minimap-Ordner. Erste Programmausgabe mit eingebautem ConPTY 3.588 ms, mit mitgeliefertem ConPTY 2.888 ms. Zehn Wiederholungen mit `measure-pty-start` ergaben 10/10 mit Ausgabe, Skriptmedian 6.811 ms und Maximum 9.395 ms. Die beiden eigens gestarteten Sessions wurden mit Exit-Code 0 gestoppt und erschienen danach nicht mehr in der Liste. Lokale Skriptkopien mit eindeutigen Namen und Prüfung der Startantwort. Keine Aussage über die Streuung bei Leerlauf. Protokolle unter `artifacts/waves/live-*.log`.

- 2026-12-12, Das zuvor vollständig übersprungene Windows-ConPTY-Modul führte im Arbeitsbaum von terminal/55 50 Fälle gegen den echten Helfer aus. Alle 50 bestanden einschließlich getrennter Prozessbäume mit unabhängigem Testdienst. Der Testdienst ist kein Claude-Dienst. Die vollständige Paketabnahme bleibt getrennt.
